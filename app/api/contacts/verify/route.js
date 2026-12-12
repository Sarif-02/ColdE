import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
  enforceRateLimit,
} from '@/lib/recovery/api'
import { assessMailbox, verificationStatus } from '@/lib/recovery/verification.mjs'

export const POST = route(async (request) => {
  const { db, user } = await actor('verify_contact', 5)
  const input = await jsonBody(request, 1000)
  if (input.validationAuthorized !== true)
    throw new RequestError('Confirm permission to share this address for validation.')
  if (typeof input.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.id))
    throw new RequestError('Choose an existing contact.')
  const contact = checked(
    await db
      .from('colde_contacts')
      .select('id,email,kind,reviewed_at,permission,verification')
      .eq('user_id', user.id)
      .eq('id', input.id)
      .maybeSingle(),
  )
  if (!contact) throw new RequestError('Contact unavailable.', 404)
  const suppressed = checked(
    await db
      .from('colde_suppressions')
      .select('email')
      .eq('user_id', user.id)
      .eq('email', contact.email)
      .maybeSingle(),
  )
  if (suppressed) throw new RequestError('This contact opted out.', 409)
  if (contact.verification && verificationStatus(contact.verification) !== 'expired')
    return { verification: contact.verification }
  const key = process.env.SENDGRID_VALIDATION_API_KEY
  if (!key)
    throw new RequestError('Validation requires a dedicated SendGrid validation key.', 409)
  if (
    !checked(
      await db.rpc('colde_rate', { p_bucket: 'validation:sendgrid', p_max: 7, p_seconds: 1 }),
    )
  )
    throw new RequestError('Validation is busy. Try again shortly.', 429)
  await enforceRateLimit(db, contact.id, 'verify_once', 1, 60)
  const status = await assessMailbox(contact, key)
  const verification = { provider: 'SendGrid', status, checked_at: new Date().toISOString() }
  const saved = checked(
    await db
      .from('colde_contacts')
      .update({ verification })
      .eq('id', contact.id)
      .eq('user_id', user.id)
      .eq('email', contact.email)
      .eq('reviewed_at', contact.reviewed_at)
      .select('id')
      .maybeSingle(),
  )
  if (!saved) throw new RequestError('This contact changed. Reload and check the record.', 409)
  return { verification }
})
