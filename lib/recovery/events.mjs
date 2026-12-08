import { createHmac } from 'node:crypto'
import { matchesSecret } from './security.mjs'
export function validRelayEvent(
  raw,
  timestamp,
  signature,
  secret,
  now = Date.now(),
) {
  if (
    !secret ||
    !/^\d{10}$/.test(timestamp) ||
    Math.abs(now / 1000 - Number(timestamp)) > 300
  )
    return false
  return matchesSecret(
    signature,
    createHmac('sha256', secret)
      .update(timestamp + '.' + raw)
      .digest('hex'),
  )
}
