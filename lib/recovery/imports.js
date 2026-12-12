import { checked, RequestError } from './result.mjs'
import { contactRecord, readContacts, countryCode, mappedCsv } from './contacts.mjs'
import { classifyWebsite } from './website.mjs'
import { createHash } from 'node:crypto'
export async function linkBusiness(db, userId, row, businessId) {
  if (!businessId) return { ...row, business_id: null }
  const business = checked(
    await db
      .from('colde_businesses')
      .select('name,country')
      .eq('user_id', userId)
      .eq('id', businessId)
      .maybeSingle(),
  )
  if (!business || business.name.trim() !== row.business || business.country !== row.country)
    throw new RequestError(
      'The selected business must match this contact’s business name and country.',
      422,
    )
  return { ...row, business_id: businessId }
}
export async function importContacts(db, userId, input) {
  let rows
  try {
    rows =
      input.csv !== undefined ? readContacts(input.csv, input.mapping) : [contactRecord(input)]
  } catch (error) {
    throw new RequestError(error.message)
  }
  if (input.csv === undefined && input.businessId)
    rows = [await linkBusiness(db, userId, rows[0], input.businessId)]
  if (input.csv !== undefined && rows.some((row) => row.business_id)) {
    const ids = [...new Set(rows.map((row) => row.business_id).filter(Boolean))]
    const matches = new Map()
    for (let i = 0; i < ids.length; i += 50) {
      const linked = checked(
        await db
          .from('colde_businesses')
          .select('id,name,country')
          .eq('user_id', userId)
          .in('id', ids.slice(i, i + 50)),
      )
      for (const b of linked) matches.set(b.id, b)
    }
    rows = rows.map((row, i) => {
      const b = matches.get(row.business_id)
      if (row.business_id && (b?.name.trim() !== row.business || b?.country !== row.country))
        throw new RequestError(
          'Check the saved business ID, name and country on row ' + (i + 2) + '.',
          422,
        )
      return { ...row, business_id: row.business_id || null }
    })
  }
  const values = [
    ...new Map(rows.map((row) => [row.email, { ...row, user_id: userId }])).values(),
  ]
  const added = checked(
    await db
      .from('colde_contacts')
      .upsert(values, { onConflict: 'user_id,email', ignoreDuplicates: true })
      .select('id'),
  )
  return { added: added.length, duplicates: rows.length - added.length }
}
export async function importBusinesses(db, userId, input) {
  let rows
  try {
    rows = mappedCsv(
      input.csv,
      input.mapping || {},
      ['name', 'country', 'city', 'category', 'source', 'website'],
      5,
      (b) => {
        const country = countryCode(b.country)
        if (
          !country ||
          ![b.name, b.city, b.category, b.source].every(
            (v) => typeof v === 'string' && v.trim() && v.length <= 250,
          )
        )
          throw Error('Business details and an authorized source are required.')
        const classification = {
          ...classifyWebsite([b.website]),
          attribution: b.source,
        }
        return {
          user_id: userId,
          provider: 'CSV',
          source_id: createHash('sha256')
            .update([b.name, country, b.city].join('\n'))
            .digest('hex'),
          name: b.name,
          country,
          city: b.city,
          category: b.category,
          classification,
        }
      },
    )
  } catch (error) {
    throw new RequestError(error.message)
  }
  const result = checked(
    await db
      .from('colde_businesses')
      .upsert(rows, {
        onConflict: 'user_id,provider,source_id',
        ignoreDuplicates: true,
      })
      .select('id'),
  )
  return { added: result.length, duplicates: rows.length - result.length }
}
