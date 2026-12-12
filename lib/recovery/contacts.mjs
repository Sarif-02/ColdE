import { parse } from 'csv-parse/sync'

import { countries } from './markets.mjs'
export { countries }
export function countryCode(value) {
  const input = String(value || '')
    .trim()
    .toLowerCase()
  if (input === 'uae') return 'AE'
  return (
    Object.keys(countries).find((k) =>
      [k.toLowerCase(), countries[k].toLowerCase()].includes(input),
    ) || ''
  )
}
export function emailAddress(value) {
  const email = String(value || '')
    .trim()
    .toLowerCase()
  if (
    email.length > 254 ||
    !/^[a-z0-9_%+.-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email) ||
    email.includes('..')
  )
    throw new Error('Enter a single valid email address.')
  return email
}
export function contactRecord(input) {
  const business = String(input.business || '').trim()
  const source = String(input.source || '').trim()
  const country = countryCode(input.country)
  if (!business || business.length > 180 || !source || source.length > 500 || !country)
    throw new Error('Business, supported country and contact source are required.')
  const kind = input.kind || 'unknown'
  if (!['general', 'individual', 'unknown'].includes(kind))
    throw new Error('Contact type must be general, individual or unknown.')
  return { email: emailAddress(input.email), business, source, country, kind }
}
export function mappedCsv(csv, mapping, fields, required, normalize) {
  if (typeof csv !== 'string' || Buffer.byteLength(csv) > 128000)
    throw new Error('CSV exceeds 128 KB.')
  const rows = parse(csv, {
    bom: true,
    trim: true,
    skip_empty_lines: true,
    max_record_size: 4096,
  })
  if (rows.length < 2 || rows.length > 501)
    throw new Error('Import between 1 and 500 records.')
  const [headers, ...records] = rows
  if (new Set(headers).size !== headers.length) throw new Error('CSV headers must be unique.')
  const columns = fields.map((k) => [k, headers.indexOf(mapping[k] || k)])
  if (columns.slice(0, required).some(([, i]) => i < 0))
    throw new Error('Map the required columns: ' + fields.slice(0, required).join(', ') + '.')
  return records.map((row, i) => {
    try {
      return normalize(Object.fromEntries(columns.map(([k, n]) => [k, row[n]])))
    } catch (error) {
      throw new Error('Row ' + (i + 2) + ': ' + error.message)
    }
  })
}

export function readContacts(csv, mapping = {}) {
  return mappedCsv(
    csv,
    mapping,
    ['email', 'business', 'country', 'source', 'kind', 'businessId'],
    4,
    (input) => {
      const row = contactRecord(input)
      if (!input.businessId) return row
      if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(input.businessId))
        throw Error('Invalid saved business ID.')
      return { ...row, business_id: input.businessId.toLowerCase() }
    },
  )
}
