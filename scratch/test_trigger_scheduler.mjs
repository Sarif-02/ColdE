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

async function trigger() {
  console.log('Triggering http://localhost:3000/api/scheduler ...')
  try {
    const res = await fetch('http://localhost:3000/api/scheduler', {
      headers: {
        'Authorization': `Bearer ${env.CRON_SECRET}`,
      }
    })
    console.log('Status:', res.status)
    const json = await res.json()
    console.log('Response:', JSON.stringify(json, null, 2))
  } catch (err) {
    console.error('Trigger error:', err)
  }
}

trigger()
