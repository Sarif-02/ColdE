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

async function inspect() {
  console.log('=== CAMPAIGNS ===')
  const { data: campaigns, error: cErr } = await supabase.from('campaigns').select('*')
  console.log('Campaigns:', JSON.stringify(campaigns, null, 2))
  if (cErr) console.error('Campaign error:', cErr)

  console.log('=== PROFILES ===')
  const { data: profiles, error: pErr } = await supabase.from('profiles').select('*')
  console.log('Profiles:', JSON.stringify(profiles, null, 2))
  if (pErr) console.error('Profile error:', pErr)
}

inspect()
