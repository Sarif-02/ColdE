import { createAdminClient } from '@/lib/supabase/admin'
import nodemailer from 'nodemailer'

export async function POST(request) {
    try {

        // Allow both scheduler calls and authenticated users
        const authHeader = request.headers.get('authorization')
        const isScheduler = authHeader === `Bearer ${process.env.CRON_SECRET}`

        if (!isScheduler) {
            // Check if regular user is logged in
            const { createClient } = await import('@/lib/supabase/server')
            const supabase = await createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) {
                return Response.json({ error: 'Unauthorized' }, { status: 401 })
            }
        }

        const adminSupabase = createAdminClient()

        // Get all emails sent 3+ days ago
        // that haven't received a reply
        // and haven't had a follow-up sent yet
        const threeDaysAgo = new Date()
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

        const { data: emailsToFollowUp } = await adminSupabase
            .from('emails_sent')
            .select(`
        *,
        campaigns(
          send_follow_up,
          follow_up_days,
          follow_up_template,
          briefing_why,
          briefing_offer,
          email_type
        ),
        profiles(
          sender_email,
          sender_email_token,
          sender_connected,
          full_name,
          agency_name,
          daily_limit
        )
      `)
            .eq('status', 'sent')
            .eq('replied', false)
            .eq('follow_up_sent', false)
            .lte('sent_at', threeDaysAgo.toISOString())
            .not('campaign_id', 'is', null)
            .limit(50)

        if (!emailsToFollowUp || emailsToFollowUp.length === 0) {
            return Response.json({
                success: true,
                message: 'No follow-ups needed right now',
                processed: 0,
            })
        }

        console.log(`Found ${emailsToFollowUp.length} emails needing follow-up`)

        let sent = 0
        let failed = 0

        for (const email of emailsToFollowUp) {
            try {
                // Skip if campaign has follow-up disabled
                if (!email.campaigns?.send_follow_up) continue

                // Skip if sender not connected
                if (!email.profiles?.sender_connected) continue

                const senderConfig = typeof email.profiles.sender_email_token === 'string'
                    ? JSON.parse(email.profiles.sender_email_token)
                    : email.profiles.sender_email_token

                // Generate follow-up email content
                let followUpSubject = `Re: ${email.email_subject}`
                let followUpBody = ''

                if (email.campaigns?.follow_up_template) {
                    // Use custom template if set
                    followUpBody = email.campaigns.follow_up_template
                        .replace(/{{business_name}}/g, email.business_name || 'there')
                        .replace(/{{niche}}/g, email.niche || 'business')
                } else {
                    // Generate with AI
                    try {
                        const aiResponse = await fetch(
                            `${process.env.NEXT_PUBLIC_APP_URL}/api/writer/generate`,
                            {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    niche: email.niche,
                                    country: email.country,
                                    city: email.city,
                                    briefingWhy: email.campaigns?.briefing_why || '',
                                    briefingOffer: email.campaigns?.briefing_offer || '',
                                    briefingInstructions: 'This is a follow-up email. The first email was sent 3 days ago with no reply. Keep it very short — 2-3 lines max. Be friendly and casual. Just checking in.',
                                    mustInclude: 'Mention this is a follow-up to your previous email',
                                    mustNotInclude: 'Do not be pushy or aggressive',
                                    senderName: email.profiles?.full_name || 'Sarif',
                                    agencyName: email.profiles?.agency_name || 'ColdE',
                                    emailType: 'ai',
                                    businessName: email.business_name,
                                    isPreview: false,
                                }),
                            }
                        )
                        const aiData = await aiResponse.json()
                        followUpBody = aiData.body || defaultFollowUp(
                            email.business_name,
                            email.profiles?.full_name
                        )
                    } catch {
                        followUpBody = defaultFollowUp(
                            email.business_name,
                            email.profiles?.full_name
                        )
                    }
                }

                // Create transporter
                let transporter
                if (
                    senderConfig?.method === 'gmail' ||
                    senderConfig?.smtp_host?.includes('gmail')
                ) {
                    transporter = nodemailer.createTransport({
                        service: 'gmail',
                        auth: {
                            user: senderConfig.smtp_user,
                            pass: senderConfig.smtp_pass,
                        },
                    })
                } else {
                    transporter = nodemailer.createTransport({
                        host: senderConfig.smtp_host,
                        port: parseInt(senderConfig.smtp_port || '587'),
                        secure: senderConfig.smtp_port === '465',
                        auth: {
                            user: senderConfig.smtp_user,
                            pass: senderConfig.smtp_pass,
                        },
                    })
                }

                // Send follow-up
                await transporter.sendMail({
                    from: `${email.profiles?.full_name || 'Sarif'} <${email.profiles.sender_email}>`,
                    to: email.recipient_email,
                    subject: followUpSubject,
                    text: followUpBody,
                    html: `
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333;">
              ${followUpBody.split('\n').map(line =>
                        line.trim()
                            ? `<p style="margin:0 0 12px;line-height:1.6;">${line}</p>`
                            : '<br/>'
                    ).join('')}
              <hr style="border:none;border-top:1px solid #eee;margin:24px 0;"/>
              <p style="font-size:11px;color:#999;">Sent via ColdE</p>
            </div>
          `,
                })

                // Mark follow-up as sent in database
                await adminSupabase
                    .from('emails_sent')
                    .update({
                        follow_up_sent: true,
                        follow_up_sent_at: new Date().toISOString(),
                        follow_up_count: (email.follow_up_count || 0) + 1,
                    })
                    .eq('id', email.id)

                sent++
                console.log(`Follow-up sent to ${email.recipient_email}`)

                // Small delay between sends
                await new Promise(r => setTimeout(r, 3000))

            } catch (err) {
                console.error(`Follow-up failed for ${email.recipient_email}:`, err)
                failed++
                continue
            }
        }

        return Response.json({
            success: true,
            message: `Follow-ups complete`,
            sent,
            failed,
            processed: emailsToFollowUp.length,
        })

    } catch (error) {
        console.error('Follow-up route error:', error)
        return Response.json(
            { error: error.message },
            { status: 500 }
        )
    }
}

// Default follow-up template if AI fails
function defaultFollowUp(businessName, senderName) {
    return `Hi ${businessName ? businessName.split(' ')[0] : 'there'},

I just wanted to follow up on my previous email about building a website for ${businessName || 'your business'}.

I know things get busy — just wanted to make sure my message didn't get lost!

Would you be open to a quick chat about it?

Best,
${senderName || 'Sarif'}`
}