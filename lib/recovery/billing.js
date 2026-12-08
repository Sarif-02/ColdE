import Stripe from 'stripe'
import plans from './plans.json'
import { RequestError } from './api'
export { plans }
export function billingProvider() {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key?.startsWith('sk_test_'))
    throw new RequestError('Configure a test-mode Stripe account.', 503)
  return new Stripe(key, { maxNetworkRetries: 1, timeout: 8000 })
}
export function planPrice(id) {
  return (
    plans.some((p) => p.id === id) &&
    process.env['STRIPE_PRICE_' + id.toUpperCase()]
  )
}
