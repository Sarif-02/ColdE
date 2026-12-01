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

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY
)

async function testFull() {
  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${env.CRON_SECRET}`,
  }

  const business = {
    name: "Godfather's Pizza",
    address: "United States",
    niche: "Restaurant",
    country: "United States",
    city: ""
  }

  console.log('--- Testing Email Finder via SerpAPI ---')
  console.log('SERPAPI_KEY in .env.local:', env.SERPAPI_KEY ? 'PRESENT' : 'MISSING')

  const resEmails = await fetch(`${env.NEXT_PUBLIC_APP_URL}/api/finder/emails`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ businesses: [business] }),
  })

  console.log('Email Finder status:', resEmails.status)
  const dataEmails = await resEmails.json()
  console.log('Email Finder response:', JSON.stringify(dataEmails, null, 2))

  console.log('\n--- Testing AI Writer ---')
  console.log('GEMINI_API_KEY in .env.local:', env.GEMINI_API_KEY ? 'PRESENT' : 'MISSING')

  const resWriter = await fetch(`${env.NEXT_PUBLIC_APP_URL}/api/writer/generate`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      niche: "Restaurant",
      country: "United States",
      city: "",
      briefingWhy: "They don't have a website",
      briefingOffer: "I can build them in just 1 week",
      senderName: "Sarif",
      agencyName: "Sarif Bakery",
      emailType: "ai",
      businessName: "Godfather's Pizza",
      isPreview: false,
    }),
  })

  console.log('Writer status:', resWriter.status)
  const dataWriter = await resWriter.json()
  console.log('Writer response:', JSON.stringify(dataWriter, null, 2))
}

testFull()
