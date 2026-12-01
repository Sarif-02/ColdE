import { createClient } from '@/lib/supabase/server'

console.log("WRITER ROUTE HIT"); // tempararely to check whether manual sendind request to this generate

export async function POST(request) {
  try {
    // Check for cron authorization or user session
    const authHeader = request.headers.get('authorization')
    const isCron = process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`

    if (!isCron) {
      // Verify user is logged in
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return Response.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }
    }

    // Get all data from request
    const {
      niche,
      country,
      city,
      briefingWhy,
      briefingOffer,
      briefingInstructions,
      mustInclude,
      mustNotInclude,
      portfolioSummary,
      senderName,
      agencyName,
      emailType,
      manualTemplate,
      manualSubject,
      businessName,
      businessEmail,
      isPreview,
    } = await request.json()

    // ==========================================
    // MANUAL TEMPLATE — just replace variables
    // ==========================================
    if (emailType === 'manual') {
      const sampleBusiness = businessName || 'Your Business'
      const sampleCity = city || country

      const body = (manualTemplate || '')
        .replace(/{{business_name}}/g, sampleBusiness)
        .replace(/{{city}}/g, sampleCity)
        .replace(/{{niche}}/g, niche || 'business')
        .replace(/{{owner_name}}/g, 'there')

      const subject = (manualSubject || '')
        .replace(/{{business_name}}/g, sampleBusiness)
        .replace(/{{city}}/g, sampleCity)
        .replace(/{{niche}}/g, niche || 'business')

      return Response.json({ subject, body })
    }

    // ==========================================
    // AI CUSTOM EMAIL — generate with Gemini
    // ==========================================

    // Build the prompt
    const prompt = `You are a professional cold email writer helping a web designer 
get new clients.

SENDER INFO:
Name: ${senderName}
Agency: ${agencyName}
${portfolioSummary ? `Portfolio/Work: ${portfolioSummary}` : ''}

TARGET BUSINESS:
${businessName ? `Business Name: ${businessName}` : `Business Type: ${niche}`}
Location: ${city ? `${city}, ${country}` : country}
Industry: ${niche}

WHY CONTACTING THEM:
${briefingWhy}

WHAT IS BEING OFFERED:
${briefingOffer}

${briefingInstructions ? `SPECIAL INSTRUCTIONS:\n${briefingInstructions}` : ''}

${mustInclude ? `MUST INCLUDE IN EMAIL:\n${mustInclude}` : ''}

${mustNotInclude ? `MUST NOT INCLUDE IN EMAIL:\n${mustNotInclude}` : ''}

${isPreview ? 'This is a preview — write for a sample business.' : ''}

Write a cold outreach email with these rules:
1. Subject line must be short and curiosity-driven (max 8 words)
2. Email body must be conversational and friendly — not corporate
3. Maximum 5-6 short paragraphs
4. End with a simple low-pressure question to encourage reply
5. Include sender name at the end
6. Never sound like a template or mass email
7. Be specific to their industry
8. Strictly follow all MUST INCLUDE and MUST NOT INCLUDE rules

Respond ONLY in this exact JSON format with no extra text:
{
  "subject": "your subject line here",
  "body": "your full email body here with line breaks as \\n"
}`

    // Call Gemini API (use standard gemini-1.5-flash model)
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }],
          }],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 2000,
            responseMimeType: "application/json"
          },
        }),
      }
    )

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text();
      console.error('Gemini API Error:', errorText);

      return Response.json(
        { error: 'Failed to generate email from Gemini API', details: errorText },
        { status: geminiResponse.status }
      );
    }

    const geminiData = await geminiResponse.json();
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

    let subject = ''
    let body = ''

    try {
      // Clean markdown code blocks from Gemini response if present
      let cleaned = rawText
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim()

      const firstBrace = cleaned.indexOf('{')
      const lastBrace = cleaned.lastIndexOf('}')
      if (firstBrace !== -1 && lastBrace !== -1) {
        cleaned = cleaned.slice(firstBrace, lastBrace + 1)
      }

      const parsed = JSON.parse(cleaned)
      subject = parsed.subject || ''
      body = (parsed.body || '').replace(/\\n/g, '\n')
    } catch (err) {
      console.warn('JSON parse failed for Gemini response, trying regex extraction:', rawText)

      const subjectMatch = rawText.match(/"subject"\s*:\s*"([^"]+)"/)
      subject = subjectMatch?.[1] || 'Quick question about your business'

      const bodyMatch = rawText.match(/"body"\s*:\s*"([\s\S]*?)"(?:\s*[,}])/)
      if (bodyMatch?.[1]) {
        body = bodyMatch[1]
          .replace(/\\n/g, '\n')
          .replace(/\\"/g, '"')
          .trim()
      } else {
        body = rawText
          .replace(/"subject"[^,]+,/, '')
          .replace(/["{}]/g, '')
          .replace(/body\s*:\s*/i, '')
          .trim()
      }
    }

    body = body.replace(/\\n/g, '\n').trim()

    if (!subject) subject = 'Quick question about your business'
    if (!body) body = 'Hi there, I noticed your business and wanted to reach out regarding a potential website opportunity.'

    return Response.json({ subject, body })

  } catch (error) {
    console.error('Email writer error:', error)
    return Response.json(
      { error: 'Failed to generate email: ' + error.message },
      { status: 500 }
    )
  }
}