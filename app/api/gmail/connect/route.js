import { NextResponse } from 'next/server'

export async function GET(request) {
    const { origin } = new URL(request.url)
    const params = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        redirect_uri: `${origin}/api/gmail/callback`,
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email',
        access_type: 'offline',   // required to get a refresh_token
        prompt: 'consent',        // forces refresh_token every time, not just first connect
    })
    return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
}