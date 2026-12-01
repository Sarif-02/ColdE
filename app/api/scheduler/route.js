import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmailForProfile } from '@/lib/mailer'

// This runs every 30 minutes automatically via Vercel Cron
// It checks all active campaigns and sends emails
// according to each campaign's schedule and limits

export async function GET(request) {
  try {
    // Security check — only Vercel can call this
    // vercel need pro to use job schedular there now i am using github action schedular            
    // or you manually with the secret
    const authHeader = request.headers.get('authorization')
    if (
      process.env.NODE_ENV === 'production' &&
      authHeader !== `Bearer ${process.env.CRON_SECRET}`
    ) {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const adminSupabase = createAdminClient()
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const currentHour = now.getHours()
    const currentMinute = now.getMinutes()
    const currentTime = `${String(currentHour).padStart(2, '0')}:${String(currentMinute).padStart(2, '0')}`

    // Get current day of week
    const days = [
      'sunday', 'monday', 'tuesday',
      'wednesday', 'thursday', 'friday', 'saturday',
    ]
    const currentDay = days[now.getDay()]

    console.log(`Scheduler running: ${now.toISOString()}`)

    // Get all active campaigns
    const { data: campaigns } = await adminSupabase
      .from('campaigns')
      .select('*')
      .eq('status', 'active')

    if (!campaigns || campaigns.length === 0) {
      return Response.json({
        success: true,
        message: 'No active campaigns',
        processed: 0,
      })
    }

    let totalProcessed = 0
    let totalSent = 0

    for (const campaign of campaigns) {
      try {
        // Determine campaign local day and time based on configured timezone
        const tz = campaign.timezone || 'UTC'
        let localTimeStr = currentTime
        let localDayStr = currentDay

        try {
          const timeFormatter = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })
          localTimeStr = timeFormatter.format(now)

          const dayFormatter = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            weekday: 'long',
          })
          localDayStr = dayFormatter.format(now).toLowerCase()
        } catch (tzErr) {
          console.warn(`Timezone format error for ${tz}, using default time`, tzErr)
        }

        // Check if today is a send day for this campaign
        const sendToday = campaign[`send_${localDayStr}`]
        if (!sendToday) {
          console.log(`Campaign "${campaign.name}" skipped: ${localDayStr} is not configured as a send day`)
          continue
        }

        // Check if campaign duration has ended
        if (campaign.duration_end) {
          const endDate = new Date(campaign.duration_end)
          if (now > endDate) {
            // Mark campaign as completed
            await adminSupabase
              .from('campaigns')
              .update({ status: 'completed' })
              .eq('id', campaign.id)
            console.log(`Campaign "${campaign.name}" marked as completed (duration ended)`)
            continue
          }
        }

        // Check if within send time window
        const startTime = campaign.send_time_start || '09:00'
        const endTime = campaign.send_time_end || '18:00'
        if (localTimeStr < startTime || localTimeStr > endTime) {
          console.log(`Campaign "${campaign.name}" skipped: current local time ${localTimeStr} is outside window (${startTime} - ${endTime})`)
          continue
        }

        // Check daily limit — reset if new day
        let emailsSentToday = campaign.emails_sent_today || 0
        if (campaign.last_sent_date !== today) {
          emailsSentToday = 0
          await adminSupabase
            .from('campaigns')
            .update({
              emails_sent_today: 0,
              last_sent_date: today,
            })
            .eq('id', campaign.id)
        }

        // Check if daily limit reached
        if (emailsSentToday >= campaign.daily_limit) {
          console.log(`Campaign "${campaign.name}" skipped: daily limit reached (${emailsSentToday}/${campaign.daily_limit})`)
          continue
        }

        // Calculate how many to send this run
        const remainingToday = campaign.daily_limit - emailsSentToday
        const runsPerDay = 48 // 24 hours / 30 min
        const toSendThisRun = Math.max(
          1,
          Math.ceil(campaign.daily_limit / runsPerDay)
        )
        const actualToSend = Math.min(
          toSendThisRun,
          remainingToday
        )

        // Get user's sender config
        const { data: userProfile } = await adminSupabase
          .from('profiles')
          .select('*')
          .eq('id', campaign.user_id)
          .single()

        if (
          !userProfile?.sender_connected ||
          !userProfile?.sender_email
        ) {
          console.warn(`Campaign "${campaign.name}" skipped: User ${campaign.user_id} sender profile not connected or missing email`)
          continue
        }

        // Get user's portfolio links
        const { data: portfolioLinks } = await adminSupabase
          .from('portfolio_links')
          .select('ai_summary')
          .eq('user_id', campaign.user_id)

        const portfolioSummary = (portfolioLinks || [])
          .map((l) => l.ai_summary)
          .filter(Boolean)
          .join('\n')

        // Build headers for internal server API calls
        const authHeaders = {
          'Content-Type': 'application/json',
          ...(process.env.CRON_SECRET ? { Authorization: `Bearer ${process.env.CRON_SECRET}` } : {}),
        }

        // Find businesses without websites
        const finderResponse = await fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/api/finder/businesses`,
          {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              niche: campaign.niche,
              country: campaign.country,
              city: campaign.city || '',
              limit: actualToSend * 3, // Get more than needed
            }),
          }
        )

        const finderData = await finderResponse.json()
        if (!finderResponse.ok) {
          console.error(`Business finder failed for campaign "${campaign.name}":`, finderData)
          continue
        }

        const businesses = finderData.businesses || []

        if (businesses.length === 0) {
          console.log(`Campaign "${campaign.name}": No matching businesses found`)
          continue
        }

        // Get already contacted emails to avoid duplicates
        const { data: alreadyContacted } = await adminSupabase
          .from('emails_sent')
          .select('recipient_email')
          .eq('user_id', campaign.user_id)

        const contactedEmails = new Set(
          (alreadyContacted || []).map((e) => e.recipient_email)
        )

        // Find emails for businesses
        let sent = 0

        for (const business of businesses) {
          if (sent >= actualToSend) break

          try {
            // Check if business already has an email extracted from OpenStreetMap
            let recipientEmail = business.email || null

            // Search for email using finder if not found on business record
            if (!recipientEmail && process.env.SERPAPI_KEY) {
              const emailFinderResponse = await fetch(
                `${process.env.NEXT_PUBLIC_APP_URL}/api/finder/emails`,
                {
                  method: 'POST',
                  headers: authHeaders,
                  body: JSON.stringify({
                    businesses: [business],
                  }),
                }
              )
              const emailData = await emailFinderResponse.json()
              const result = emailData.results?.[0]
              if (result?.emails?.length > 0) {
                recipientEmail = result.emails[0]
              }
            }

            console.log('Processing business:', business.name, 'email:', recipientEmail)

            // Skip if no email found
            if (!recipientEmail) continue

            // Skip if already contacted
            if (contactedEmails.has(recipientEmail)) continue

            // Generate personalized email with AI
            const writerResponse = await fetch(
              `${process.env.NEXT_PUBLIC_APP_URL}/api/writer/generate`,
              {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                  niche: campaign.niche,
                  country: campaign.country,
                  city: campaign.city,
                  briefingWhy: campaign.briefing_why,
                  briefingOffer: campaign.briefing_offer,
                  briefingInstructions:
                    campaign.briefing_instructions,
                  mustInclude: campaign.must_include,
                  mustNotInclude: campaign.must_not_include,
                  portfolioSummary,
                  senderName: userProfile.full_name || 'Sarif',
                  agencyName:
                    userProfile.agency_name || 'ColdE',
                  emailType: campaign.email_type,
                  manualTemplate: campaign.manual_template,
                  businessName: business.name,
                  isPreview: false,
                }),
              }
            )

            const { subject, body } =
              await writerResponse.json()

            if (!subject || !body) continue


            // ...

            await sendEmailForProfile(adminSupabase, userProfile, {
              to: recipientEmail,
              subject,
              text: body,
              html: formatEmailHtml(body),
            })

            // Log to database
            await adminSupabase
              .from('emails_sent')
              .insert({
                user_id: campaign.user_id,
                campaign_id: campaign.id,
                recipient_email: recipientEmail,
                business_name: business.name,
                niche: campaign.niche,
                country: campaign.country,
                city: campaign.city || '',
                email_subject: subject,
                email_body: body,
                status: 'sent',
                replied: false,
                sent_at: new Date().toISOString(),
              })

            // Update daily stats
            await updateDailyStats(
              adminSupabase,
              campaign.user_id,
              today
            )

            // Add to contacted set
            contactedEmails.add(recipientEmail)
            sent++
            totalSent++

            // Wait 5 seconds between emails
            // Looks human — avoids spam detection
            if (sent < actualToSend) {
              await new Promise((r) => setTimeout(r, 5000))
            }

          } catch (emailErr) {
            console.error(
              'Error sending individual email:',
              emailErr
            )

            // Log as failed
            await adminSupabase
              .from('emails_sent')
              .insert({
                user_id: campaign.user_id,
                campaign_id: campaign.id,
                recipient_email: 'unknown',
                business_name: business.name || '',
                niche: campaign.niche,
                country: campaign.country,
                city: campaign.city || '',
                email_subject: '',
                email_body: '',
                status: 'failed',
                replied: false,
                sent_at: new Date().toISOString(),
              })

            continue
          }
        }

        // Update campaign sent count
        if (sent > 0) {
          await adminSupabase
            .from('campaigns')
            .update({
              emails_sent_today: emailsSentToday + sent,
              last_sent_date: today,
            })
            .eq('id', campaign.id)
        }

        totalProcessed++

      } catch (campaignErr) {
        console.error(
          `Error processing campaign ${campaign.id}:`,
          campaignErr
        )
        continue
      }
    }

    return Response.json({
      success: true,
      message: `Processed ${totalProcessed} campaigns, sent ${totalSent} emails`,
      timestamp: now.toISOString(),
    })

  } catch (error) {
    console.error('Scheduler error:', error)
    return Response.json(
      { error: 'Scheduler failed', details: error.message },
      { status: 500 }
    )
  }
}

// Format email body as HTML
function formatEmailHtml(body) {
  return `
    <div style="font-family: Arial, sans-serif; 
      max-width: 600px; margin: 0 auto; 
      padding: 20px; color: #333;">
      ${body.split('\n').map((line) =>
    line.trim()
      ? `<p style="margin: 0 0 12px; line-height: 1.6;">
              ${line}
            </p>`
      : '<br/>'
  ).join('')}
      <hr style="border: none; border-top: 1px solid #eee; 
        margin: 24px 0;" />
      <p style="font-size: 11px; color: #999;">
        Sent via ColdE — AI Email Outreach
      </p>
    </div>
  `
}

// Update or create daily stats row
async function updateDailyStats(supabase, userId, today) {
  const { data: existing } = await supabase
    .from('daily_stats')
    .select('*')
    .eq('user_id', userId)
    .eq('date', today)
    .single()

  if (existing) {
    await supabase
      .from('daily_stats')
      .update({ emails_sent: existing.emails_sent + 1 })
      .eq('id', existing.id)
  } else {
    await supabase
      .from('daily_stats')
      .insert({
        user_id: userId,
        date: today,
        emails_sent: 1,
        daily_limit: 50,
      })
  }
}