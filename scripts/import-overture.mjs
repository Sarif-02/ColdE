import { readFile, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

// Use explicit operator-supplied target variables. This command never loads .env.local.
const [file, expectedOrigin] = process.argv.slice(2)
if (
  !file ||
  !expectedOrigin ||
  new URL(process.env.OVERTURE_IMPORT_URL).origin !== expectedOrigin
)
  throw Error(
    'Set OVERTURE_IMPORT_URL and OVERTURE_IMPORT_SERVICE_KEY, then pass the extract and intended origin.',
  )
const dest = new URL(expectedOrigin)
if (
  dest.protocol !== 'https:' &&
  !['localhost', '127.0.0.1'].includes(dest.hostname)
)
  throw Error('Use HTTPS for a remote database.')
if ((await stat(file)).size > 8 * 1024 ** 2)
  throw Error('Split this market into smaller supported regions before import.')
const { country, city, release, bbox, places, coverage } = JSON.parse(
  await readFile(file, 'utf8'),
)
const digest = createHash('sha256')
  .update(JSON.stringify([country, city, release, bbox, places]))
  .digest('hex')
const client = createClient(
  expectedOrigin,
  process.env.OVERTURE_IMPORT_SERVICE_KEY,
  { auth: { persistSession: false } },
)
const { data, error } = await client.rpc('colde_import_overture', {
  p_country: country,
  p_city: city,
  p_release: release,
  p_bbox: bbox,
  p_digest: digest,
  p_places: places,
})
if (error)
  throw Error('Regional import failed: ' + error.code + ' ' + error.message)
if (process.argv.includes('--coverage')) {
  const sum = key => Object.values(coverage || {}).reduce((n, group)=>n+group[key],0)
  if(sum('places')!==places.length) throw Error('Coverage summary does not match region')
  const fields=await client.rpc('colde_set_region_fields',{
    p_digest:digest,p_places:places.length,p_email:sum('email_field'),p_role:sum('role_field'),
  })
  if(fields.error) throw Error('Region imported but field summary failed. Retry with migration 21.')
}
console.log(country, city, release, data, 'places', digest)
