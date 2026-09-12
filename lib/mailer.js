import nodemailer from 'nodemailer'

// Returns a ready-to-use Nodemailer transporter for a given profile row.
// Handles both OAuth (Gmail) and SMTP (app password) senders.
// Pass an admin/service-role supabase client so it can update the refreshed token.
import { google } from 'googleapis'

// Returns a valid (non-expired) OAuth access token for a profile,
// refreshing and saving it if needed. Throws if not an OAuth sender.
export async function getValidAccessToken(supabase, profile) {
    if (!profile.sender_refresh_token) {
        throw new Error('Not an OAuth-connected sender')
    }

    const expired = !profile.sender_token_expires_at ||
        new Date(profile.sender_token_expires_at) <= new Date(Date.now() + 60_000)

    if (!expired) {
        return profile.sender_email_token
    }

    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
            refresh_token: profile.sender_refresh_token,
            grant_type: 'refresh_token',
        }),
    })
    const refreshed = await refreshRes.json()

    if (!refreshRes.ok || !refreshed.access_token) {
        console.error('Gmail token refresh failed:', refreshed)
        throw new Error('Gmail connection expired. Please reconnect it in Settings.')
    }

    await supabase
        .from('profiles')
        .update({
            sender_email_token: refreshed.access_token,
            sender_token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
        })
        .eq('id', profile.id)

    return refreshed.access_token
}

// Returns a ready-to-use Nodemailer transporter for a given profile row.
// Handles both OAuth (Gmail) and SMTP (app password) senders.
// Pass an admin/service-role supabase client so it can update the refreshed token.
export async function getTransporterForProfile(supabase, profile) {
  if (profile.sender_refresh_token) {
    // --- OAuth (Gmail) sender ---
    let accessToken = profile.sender_email_token
    const expired = !profile.sender_token_expires_at ||
      new Date(profile.sender_token_expires_at) <= new Date(Date.now() + 60_000)

    if (expired) {
      const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          refresh_token: profile.sender_refresh_token,
          grant_type: 'refresh_token',
        }),
      })
      const refreshed = await refreshRes.json()

      if (!refreshRes.ok || !refreshed.access_token) {
        console.error('Gmail token refresh failed:', refreshed)
        throw new Error('Gmail connection expired. Please reconnect it in Settings.')
      }

      accessToken = refreshed.access_token
      await supabase
        .from('profiles')
        .update({
          sender_email_token: accessToken,
          sender_token_expires_at: new Date(Date.now() + refreshed.expires_in * 1000).toISOString(),
        })
        .eq('id', profile.id)
    }

    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: profile.sender_email,
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        refreshToken: profile.sender_refresh_token,
        accessToken,
      },
    })
  }

  // --- SMTP (app password) sender ---
  const config = typeof profile.sender_email_token === 'string'
    ? JSON.parse(profile.sender_email_token)
    : profile.sender_email_token

  if (config?.method === 'gmail' || config?.smtp_host?.includes('gmail')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user: config.smtp_user, pass: config.smtp_pass },
    })
  }

  return nodemailer.createTransport({
    host: config.smtp_host,
    port: parseInt(config.smtp_port || '587'),
    secure: config.smtp_port === '465',
    auth: { user: config.smtp_user, pass: config.smtp_pass },
  })
}


// Sends an email via the Gmail API (works with the 'gmail.send' scope — no SMTP needed)
export async function sendViaGmailApi(adminSupabase, profile, { to, subject, html, text }) {
    const accessToken = await getValidAccessToken(adminSupabase, profile)

    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        `${process.env.NEXT_PUBLIC_APP_URL}/api/gmail/callback`
    )
    oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: profile.sender_refresh_token,
    })

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client })

    const messageParts = [
        `From: ${profile.sender_email}`,
        `To: ${to}`,
        `Subject: ${subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=utf-8',
        '',
        html || text,
    ]
    const rawMessage = Buffer.from(messageParts.join('\n'))
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')

    await gmail.users.messages.send({
        userId: 'me',
        requestBody: { raw: rawMessage },
    })
}

// Sends an email using whichever method this profile is connected with
export async function sendEmailForProfile(adminSupabase, profile, { to, subject, html, text }) {
  if (profile.sender_refresh_token) {
    await sendViaGmailApi(adminSupabase, profile, { to, subject, html, text })
  } else {
    const transporter = await getTransporterForProfile(adminSupabase, profile)
    await transporter.sendMail({
      from: `${profile.sender_email}`,
      to,
      subject,
      text,
      html,
    })
  }
}