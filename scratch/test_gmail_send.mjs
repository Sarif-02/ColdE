import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

const envContent = fs.readFileSync('./.env.local', 'utf8')
const env = {}
envContent.split('\n').forEach(line => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/)
  if (match) {
    let value = match[2] || ''
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
    env[match[1]] = value.trim()
  }
})

// Set process env
Object.assign(process.env, env)

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
)

async function testGmail() {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('sender_connected', true)
    .single()

  console.log('Testing Profile:', profile.sender_email)
  console.log('Token expires at:', profile.sender_token_expires_at)
  console.log('Current time:', new Date().toISOString())

  const expired = !profile.sender_token_expires_at ||
      new Date(profile.sender_token_expires_at) <= new Date(Date.now() + 60_000)

  console.log('Is token expired?', expired)

  if (expired) {
    console.log('Refreshing Gmail access token...')
    const refreshRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: env.GOOGLE_CLIENT_ID,
            client_secret: env.GOOGLE_CLIENT_SECRET,
            refresh_token: profile.sender_refresh_token,
            grant_type: 'refresh_token',
        }),
    })
    const refreshed = await refreshRes.json()
    console.log('Token Refresh Result Status:', refreshRes.status)
    console.log('Token Refresh Response:', refreshed)
  }
}

testGmail()
