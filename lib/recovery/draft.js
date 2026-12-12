import { RequestError } from './result.mjs'
import { languages } from './markets.mjs'
export async function generateDraft(input) {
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
    isPreview,
  } = input

  // ==========================================
  // MANUAL TEMPLATE — just replace variables
  // ==========================================
  if (emailType === 'manual') {
    const sampleBusiness = businessName || 'Your Business'
    const sampleCity = city || country || ''

    const body = (manualTemplate || '')
      .replace(/{{business_name}}/g, sampleBusiness)
      .replace(/{{city}}/g, sampleCity)
      .replace(/{{niche}}/g, niche || 'business')
      .replace(/{{owner_name}}/g, 'there')

    const subject = (manualSubject || '')
      .replace(/{{business_name}}/g, sampleBusiness)
      .replace(/{{city}}/g, sampleCity)
      .replace(/{{niche}}/g, niche || 'business')

    return { subject, body }
  }

  // ==========================================
  // AI CUSTOM EMAIL — generate with Gemini
  // ==========================================

  // Build the prompt
  const prompt = `Draft a professional response for a recipient who asked for information or has an existing client relationship.

SENDER INFO:
Name: ${senderName || '[Your name]'}
Agency: ${agencyName}
${portfolioSummary ? `Portfolio/Work: ${portfolioSummary}` : ''}

TARGET BUSINESS:
${businessName ? `Business Name: ${businessName}` : `Business Type: ${niche}`}
Write the subject and body in ${languages.includes(input.language) ? input.language : 'English'}.
Location: ${city ? `${city}, ${country}` : country}
Industry: ${niche}

WHY CONTACTING THEM:
${briefingWhy}

WHAT IS BEING OFFERED:
${briefingOffer}

${briefingInstructions ? `SPECIAL INSTRUCTIONS:\n${briefingInstructions}` : ''}

${mustInclude ? `MUST INCLUDE IN EMAIL:\n${mustInclude}` : ''}

${mustNotInclude ? `MUST NOT INCLUDE IN EMAIL:\n${mustNotInclude}` : ''}

${isPreview && !businessName ? 'This is a preview for a sample business.' : ''}

Write a draft for human review using these rules:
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

  if (!process.env.GEMINI_API_KEY?.trim())
    throw new RequestError('AI writing needs a Gemini API key. Configure GEMINI_API_KEY or choose a manual template.', 503)
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite'
  const geminiResponse = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) +
      ':generateContent',
    {
      method: 'POST',
      signal: AbortSignal.timeout(30000),
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 2000,
          responseMimeType: 'application/json',
        },
      }),
    },
  ).catch(() => {
    throw new RequestError('Could not reach Gemini. Try again in a moment or choose a manual template.', 502)
  })

  if (!geminiResponse.ok) {
    if (geminiResponse.status === 429)
      throw new RequestError('Gemini reached its request or quota limit. Try again later or choose a manual template.', 429)
    if (geminiResponse.status === 404)
      throw new RequestError('The writing model is unavailable. Configure GEMINI_MODEL with a model your Gemini account can use.', 503)
    if ([401, 403].includes(geminiResponse.status))
      throw new RequestError('Gemini rejected access. Check the configured API key and its permissions or choose a manual template.', 503)
    throw new RequestError(
      'Gemini could not generate this draft. Try again or choose a manual template.',
      502,
    )
  }

  const geminiData = await geminiResponse.json()
  const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'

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
  } catch {
    throw new RequestError(
      'The provider returned an unreadable draft. Retry or choose a manual template.',
      502,
    )
  }
  if (!subject?.trim() || !body?.trim())
    throw new RequestError('The provider returned an empty draft.', 502)
  return { subject, body }
}
