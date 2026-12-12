import { verificationStatus } from './verification.mjs'
import { checked } from './result.mjs'

async function overtureContacts(db, business) {
  const region = checked(
    await db
      .from('colde_overture_regions')
      .select('release')
      .eq('country', business.country)
      .eq('city_key', business.city.trim().toLowerCase())
      .eq('active', true)
      .maybeSingle(),
  )
  if (!region) return []
  const place = checked(
    await db
      .from('colde_overture_places')
      .select(
        'name,category,colde_overture_contacts(email,dataset,license,source_record,source_date)',
      )
      .eq('country', business.country)
      .eq('city_key', business.city.trim().toLowerCase())
      .eq('release', region.release)
      .eq('id', business.source_id)
      .maybeSingle(),
  )
  if (
    !place ||
    place.name.trim() !== business.name.trim() ||
    place.category !== business.category
  )
    return []
  const rows = place.colde_overture_contacts
  if (!rows.length) return []
  const suppressed = checked(
    await db
      .from('colde_suppressions')
      .select('email')
      .eq('user_id', business.user_id)
      .in(
        'email',
        rows.map((row) => row.email),
      ),
  )
  const excluded = new Set(suppressed.map((row) => row.email))
  return rows
    .filter((row) => !excluded.has(row.email))
    .map((row) => ({
      email: row.email,
      kind: 'general',
      verification: 'unverified',
      provider: 'Overture Maps',
      release: region.release,
      dataset: row.dataset,
      license: row.license,
      recordId: row.source_record,
      observedAt: row.source_date,
      source: ['Overture', region.release, row.dataset, row.license, row.source_record].join(
        ' · ',
      ),
    }))
}

// Adapters receive a tenant-owned business loaded on the server. Results are candidates for review.
const providers = new Map([['Overture Maps', overtureContacts]])
export async function lookupBusinessContacts(db, business) {
  const lookup = providers.get(business.provider)
  const direct = checked(
    await db
      .from('colde_contacts')
      .select('email,kind,refreshed_at,source,verification')
      .eq('user_id', business.user_id)
      .eq('business_id', business.id)
      .eq('country', business.country)
      .eq('business', business.name.trim())
      .eq('kind', 'general')
      .not('permission', 'is', null)
      .gt('reviewed_at', new Date(Date.now() - 180 * 86400000).toISOString())
      .limit(50),
  )
  const suppressed = direct.length
    ? checked(
        await db
          .from('colde_suppressions')
          .select('email')
          .eq('user_id', business.user_id)
          .in(
            'email',
            direct.map((c) => c.email),
          ),
      )
    : []
  const workspace = direct
    .filter((c) => !suppressed.some((s) => s.email === c.email))
    .map((c) => ({
      email: c.email,
      kind: c.kind,
      source: c.source,
      provider: 'Workspace',
      observedAt: c.refreshed_at,
      verification: verificationStatus(c.verification),
      saved: true,
    }))
  const published = lookup ? await lookup(db, business) : []
  return [
    ...workspace,
    ...published.filter((c) => !workspace.some((w) => w.email === c.email)),
  ]
}
