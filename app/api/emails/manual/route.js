import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import nodemailer from 'nodemailer'

export async function POST(request) {
  try {
    // Verify user
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const {
      recipientEmail,
      businessName,
      niche,
      country,
      city,
      emailType,
      manualSubject,
      manualTemplate,
      briefingWhy,
      briefingOffer,
      briefingInstructions,
      mustInclude,
      mustNotInclude,
      portfolioSummary,
      senderName,
      agencyName,
    } = await request.json()

    // Step 1 — Generate email content directly
    // No internal fetch — call Gemini directly here
    let subject = ''
    let body = ''

    if (emailType === 'manual') {
      const sampleBusiness = businessName || 'Your Business'
      const sampleCity = city || country || ''

      body = (manualTemplate || '')
        .replace(/{{business_name}}/g, sampleBusiness)
        .replace(/{{city}}/g, sampleCity)
        .replace(/{{niche}}/g, niche || 'business')
        .replace(/{{owner_name}}/g, 'there')

      subject = (manualSubject || '')
        .replace(/{{business_name}}/g, sampleBusiness)
        .replace(/{{city}}/g, sampleCity)
        .replace(/{{niche}}/g, niche || 'business')

    } else {
      // AI email — call Gemini directly
      const prompt = `You are a professional cold email writer helping a web designer get new clients.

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

Write a cold outreach email with these rules:
1. Subject line must be short and curiosity-driven (max 8 words)
2. Email body must be conversational and friendly — not corporate
3. Maximum 5-6 short paragraphs
4. End with a simple low-pressure question to encourage reply
5. Include sender name at the end
6. Never sound like a template or mass email
7. Be specific to their industry

Respond ONLY in this exact JSON format with no extra text:
{
  "subject": "your subject line here",
  "body": "your full email body here with line breaks as \\n"
}`

      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.8,
              maxOutputTokens: 2000,
              responseMimeType: 'application/json',
            },
          }),
        }
      )

      const geminiData = await geminiResponse.json()
      const rawText =
        geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'

      try {
        const parsed = JSON.parse(rawText)
        subject = parsed.subject || 'Quick question about your business'
        body = (parsed.body || '').replace(/\\n/g, '\n')
      } catch {
        subject = 'Quick question about your business'
        body = rawText
      }
    }

    if (!subject || !body) {
      return Response.json(
        { error: 'Failed to generate email content' },
        { status: 500 }
      )
    }

    // Step 2 — Get sender config from database
    const adminSupabase = createAdminClient()
    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('sender_email, sender_email_token, sender_connected')
      .eq('id', user.id)
      .single()

    if (!profile?.sender_connected || !profile?.sender_email) {
      return Response.json(
        { error: 'No sender email connected. Go to Settings first.' },
        { status: 400 }
      )
    }

    // Step 3 — Send the email directly with Nodemailer
    const config = typeof profile.sender_email_token === 'string'
      ? JSON.parse(profile.sender_email_token)
      : profile.sender_email_token

    let transporter

    if (
      config?.method === 'gmail' ||
      config?.smtp_host?.includes('gmail')
    ) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: config.smtp_user,
          pass: config.smtp_pass,
        },
      })
    } else {
      transporter = nodemailer.createTransport({
        host: config.smtp_host,
        port: parseInt(config.smtp_port || '587'),
        secure: config.smtp_port === '465',
        auth: {
          user: config.smtp_user,
          pass: config.smtp_pass,
        },
      })
    }

    // Send email
    await transporter.sendMail({
      from: `${senderName || 'ColdE'} <${profile.sender_email}>`,
      to: recipientEmail,
      subject,
      text: body,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; 
          margin: 0 auto; padding: 20px; color: #333;">
          ${body.split('\n').map((line) =>
        line.trim()
          ? `<p style="margin: 0 0 12px; line-height: 1.6;">${line}</p>`
          : '<br/>'
      ).join('')}
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="font-size: 11px; color: #999;">
            Sent via ColdE — AI Email Outreach
          </p>
        </div>
      `,
    })

    // Step 4 — Log to database
    const today = new Date().toISOString().split('T')[0]

    await adminSupabase
      .from('emails_sent')
      .insert({
        user_id: user.id,
        campaign_id: null,
        recipient_email: recipientEmail,
        business_name: businessName || '',
        niche: niche || '',
        country: country || '',
        city: city || '',
        email_subject: subject,
        email_body: body,
        status: 'sent',
        replied: false,
        sent_at: new Date().toISOString(),
      })

    // Step 5 — Update daily stats
    const { data: existingStats } = await adminSupabase
      .from('daily_stats')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .single()

    if (existingStats) {
      await adminSupabase
        .from('daily_stats')
        .update({ emails_sent: existingStats.emails_sent + 1 })
        .eq('id', existingStats.id)
    } else {
      await adminSupabase
        .from('daily_stats')
        .insert({
          user_id: user.id,
          date: today,
          emails_sent: 1,
          daily_limit: 50,
        })
    }

    return Response.json({
      success: true,
      subject,
      body,
      message: `Email sent to ${recipientEmail}`,
    })

  } catch (error) {
    console.error('Manual email error:', error)
    return Response.json(
      { error: error.message || 'Server error' },
      { status: 500 }
    )
  }
}