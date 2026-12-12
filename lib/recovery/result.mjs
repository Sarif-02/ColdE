import { reviewedMarkets } from './markets.mjs'
export class RequestError extends Error {
  constructor(message, status = 400, options) {
    super(message, options)
    this.status = status
    this.code = options?.code || 'REQUEST_FAILED'
  }
}
export function checked(result) {
  if (result.error) {
    const code = result.error.code
    const [message, status, reason] = [
      '42703',
      '42P01',
      '42883',
      'PGRST202',
      'PGRST204',
      'PGRST205',
    ].includes(code)
      ? [
          'The database schema is incomplete. Run npm run doctor and apply the pending ColdE migrations.',
          503,
          'DATABASE_MIGRATION_REQUIRED',
        ]
      : code === '42501'
        ? [
            'Database access denied. Check the ColdE grants and workspace permissions.',
            403,
            'DATABASE_ACCESS_DENIED',
          ]
        : code === '23505'
          ? [
              'This record already exists in your workspace.',
              409,
              'DUPLICATE_RECORD',
            ]
          : [
              'The database could not complete this request. Use the request ID to check server logs.',
              503,
              'DATABASE_ERROR',
            ]
    throw new RequestError(message, status, {
      cause: result.error,
      code: reason,
    })
  }
  return result.data
}
export const markets = () =>
  (process.env.APPROVED_DELIVERY_COUNTRIES || '')
    .split(',')
    .map((s) => s.trim().toUpperCase())
    // ZZ is reserved for job-specific operator tests, never a campaign market.
    .filter((code) => reviewedMarkets.includes(code))
