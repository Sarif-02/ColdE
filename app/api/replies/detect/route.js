import { createAdminClient } from '@/lib/supabase/admin'
import { google } from 'googleapis'

// Check Gmail inbox for replies to sent emails
async function checkGmailReplies(senderConfig, sentEmails) {
  try {
    const config = typeof senderConfig === 'string'
      ? JSON.parse(senderConfig)
      : senderConfig

    // Only works with Gmail OAuth or Gmail SMTP
    if (
      config?.method !== 'gmail' &&
      !config?.smtp_host?.includes('gmail')
    ) {
      return []
    }

    // Set up Gmail API with OAuth2
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`
    )

    // Use the stored token
    if (config.access_token) {
      oauth2Client.setCredentials({
        access_token: config.access_token,
        refresh_token: config.refresh_token,
      })
    } else {
      // Fall back to App Password method
      // We check by searching Gmail for replies
      return await checkRepliesViaIMAP(config, sentEmails)
    }

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client })

    const repliedEmails = []

    // Check last 7 days of inbox
    const sevenDaysAgo = Math.floor(
      (Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000
    )

    // Search for replies in inbox
    const { data: messages } = await gmail.users.messages.list({
      userId: 'me',
      q: `in:inbox after:${sevenDaysAgo}`,
      maxResults: 50,
    })

    if (!messages.messages) return []

    // Get email addresses of sent emails
    const sentAddresses = new Set(
      sentEmails.map(e => e.recipient_email.toLowerCase())
    )

    // Check each inbox message
    for (const msg of messages.messages) {
      try {
        const { data: fullMsg } = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id,
          format: 'metadata',
          metadataHeaders: ['From', 'Subject', 'Date'],
        })

        const headers = fullMsg.payload?.headers || []
        const from = headers.find(h => h.name === 'From')?.value || ''
        const subject = headers.find(h => h.name === 'Subject')?.value || ''

        // Extract email from From field
        const fromEmailMatch = from.match(/<(.+?)>/) || [null, from]
        const fromEmail = fromEmailMatch[1]?.toLowerCase().trim()

        // Check if this is a reply from someone we emailed
        if (fromEmail && sentAddresses.has(fromEmail)) {
          repliedEmails.push(fromEmail)
        }
      } catch (err) {
        continue
      }
    }

    return repliedEmails

  } catch (err) {
    console.error('Gmail check error:', err)
    return []
  }
}

// Fallback — check via subject line matching
// Works when OAuth tokens not available
async function checkRepliesViaIMAP(config, sentEmails) {
  // This is a simplified version
  // For full IMAP support we'd need node-imap
  // For now return empty and rely on manual marking
  return []
}

export async function POST(request) {
  try {
    // Auth check — allow scheduler or logged in user
    const authHeader = request.headers.get('authorization')
    const isScheduler = authHeader ===
      `Bearer ${process.env.CRON_SECRET}`

    const adminSupabase = createAdminClient()

    let usersToCheck = []

    if (isScheduler) {
      // Check all users
      const { data: profiles } = await adminSupabase
        .from('profiles')
        .select('id, sender_email, sender_email_token, sender_connected')
        .eq('sender_connected', true)

      usersToCheck = profiles || []
    } else {
      // Check only the logged in user
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        return Response.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }

      const { data: profile } = await adminSupabase
        .from('profiles')
        .select('id, sender_email, sender_email_token, sender_connected')
        .eq('id', user.id)
        .single()

      if (profile) usersToCheck = [profile]
    }

    let totalRepliesFound = 0

    for (const profile of usersToCheck) {
      try {
        if (!profile.sender_connected) continue

        // Get unreplied emails for this user from last 30 days
        const thirtyDaysAgo = new Date()
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

        const { data: sentEmails } = await adminSupabase
          .from('emails_sent')
          .select('id, recipient_email, email_subject, sent_at')
          .eq('user_id', profile.id)
          .eq('status', 'sent')
          .eq('replied', false)
          .gte('sent_at', thirtyDaysAgo.toISOString())

        if (!sentEmails || sentEmails.length === 0) continue

        // Check Gmail for replies
        const repliedAddresses = await checkGmailReplies(
          profile.sender_email_token,
          sentEmails
        )

        if (repliedAddresses.length === 0) continue

        // Mark replied emails in database
        for (const replyEmail of repliedAddresses) {
          const matchingEmails = sentEmails.filter(
            e => e.recipient_email.toLowerCase() === replyEmail
          )

          for (const email of matchingEmails) {
            await adminSupabase
              .from('emails_sent')
              .update({
                replied: true,
              })
              .eq('id', email.id)

            totalRepliesFound++
            console.log(`Reply detected from: ${replyEmail}`)
          }
        }

      } catch (err) {
        console.error(`Error checking replies for user ${profile.id}:`, err)
        continue
      }
    }

    return Response.json({
      success: true,
      repliesFound: totalRepliesFound,
      usersChecked: usersToCheck.length,
      message: totalRepliesFound > 0
        ? `Found ${totalRepliesFound} new replies`
        : 'No new replies found',
    })

  } catch (error) {
    console.error('Reply detection error:', error)
    return Response.json(
      { error: error.message },
      { status: 500 }
    )
  }
}