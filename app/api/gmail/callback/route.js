import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const googleError = searchParams.get('error') // e.g. 'access_denied' if user clicks Cancel

    if (googleError) {
        return NextResponse.redirect(`${origin}/dashboard/settings?error=gmail_denied`)
    }
    if (!code) {
        return NextResponse.redirect(`${origin}/dashboard/settings?error=gmail_no_code`)
    }

    try {
        const supabase = await createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.redirect(`${origin}/login`)
        }

        // Exchange code for tokens with Google directly
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: process.env.GOOGLE_CLIENT_ID,
                client_secret: process.env.GOOGLE_CLIENT_SECRET,
                redirect_uri: `${origin}/api/gmail/callback`,
                grant_type: 'authorization_code',
            }),
        })
        const tokens = await tokenRes.json()

        if (!tokenRes.ok || !tokens.access_token) {
            console.error('Google token exchange failed:', tokens)
            return NextResponse.redirect(`${origin}/dashboard/settings?error=gmail_token_failed`)
        }

        // Get the connected Gmail address
        const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${tokens.access_token}` },
        })
        if (!profileRes.ok) {
            return NextResponse.redirect(`${origin}/dashboard/settings?error=gmail_profile_failed`)
        }
        const profile = await profileRes.json()

        // If no refresh_token, user connected before without revoking — Google won't
        // reissue one unless prompt=consent is forced (already set in /connect route)
        if (!tokens.refresh_token) {
            console.warn('No refresh_token returned for', profile.email)
        }

        const { error: dbError } = await supabase
            .from('profiles')
            .update({
                sender_email: profile.email,
                sender_email_token: tokens.access_token,
                sender_refresh_token: tokens.refresh_token,
                sender_token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
                sender_connected: true,
            })
            .eq('id', user.id)

        if (dbError) {
            console.error('Failed to save sender email:', dbError)
            return NextResponse.redirect(`${origin}/dashboard/settings?error=gmail_save_failed`)
        }

        return NextResponse.redirect(`${origin}/dashboard/settings?connected=success`)
    } catch (err) {
        console.error('Unexpected error in Gmail callback:', err)
        return NextResponse.redirect(`${origin}/dashboard/settings?error=gmail_unexpected`)
    }
}