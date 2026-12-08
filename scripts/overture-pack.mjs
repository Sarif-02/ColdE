import { writeFile, rename } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { classifyWebsite } from '../lib/recovery/website.mjs'

let input = ''
for await (const chunk of process.stdin) input += chunk
const { meta, records } = JSON.parse(input)
const coverage = {}
const messaging = [
  'wa.me',
  'whatsapp.com',
  't.me',
  'telegram.me',
  'm.me',
  'messenger.com',
]
const places = records.map(
  ({
    id,
    name,
    category,
    lon,
    lat,
    urls,
    sources,
    email_field,
    phone_field,
    role_field,
  }) => {
    const publicSites = urls.filter((value) => {
      try {
        const url = new URL(value)
        return (
          !messaging.some(
            (host) =>
              host === url.hostname || url.hostname.endsWith('.' + host),
          ) &&
          !/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(decodeURIComponent(url.pathname))
        )
      } catch {
        return false
      }
    })
    const { status, evidence } = classifyWebsite(publicSites)
    const group = (coverage[status] ||= {
      places: 0,
      email_field: 0,
      phone_field: 0,
      both: 0,
      role_field: 0,
    })
    group.places++
    group.email_field += Number(email_field)
    group.phone_field += Number(phone_field)
    group.both += Number(email_field && phone_field)
    group.role_field += Number(role_field)
    // Keep upstream dataset, license, record ID and date for attribution. Drop URL credentials and query tracking.
    const websites = [
      ...new Set(
        evidence.map(({ url }) => {
          const parsed = new URL(url)
          parsed.search = ''
          parsed.hash = ''
          return parsed.href
        }),
      ),
    ]
    return {
      id,
      name,
      category,
      lon,
      lat,
      websites,
      sources: sources.map(({ dataset, license, record_id, update_time }) => ({
        dataset,
        license,
        record_id,
        update_time,
      })),
    }
  },
)
const file = process.argv[2]
const temp = file + '.' + randomUUID() + '.tmp'
await writeFile(temp, JSON.stringify({ ...meta, places, coverage }), {
  flag: 'wx',
})
await rename(temp, file)
