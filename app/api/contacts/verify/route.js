import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
  enforceRateLimit,
} from '@/lib/recovery/api'
import { requireAccess } from '@/lib/recovery/beta.mjs'
import { assessMailbox, configuredValidator, validationAddress, verificationStatus } from '@/lib/recovery/verification.mjs'

export const POST = route(async (request) => {
  const { db, user } = await actor('verify_contact', 5)
  const input = await jsonBody(request, 1000)
  if (input.validationAuthorized !== true)
    throw new RequestError('Confirm permission to share this address for validation.')
  if (typeof input.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(input.id))
    throw new RequestError('Choose an existing contact.')
  await requireAccess(db, user.id)
  const provider = configuredValidator(user.id)
  if (!provider) throw new RequestError('Optional mailbox validation is unavailable.', 409)
  if (input.provider !== provider.name)
    throw new RequestError('Reload and confirm the validation provider.', 409)
  const contact = checked(
    await db
      .from('colde_contacts')
      .select('id,email,kind,reviewed_at,permission,verification')
      .eq('user_id', user.id)
      .eq('id', input.id)
      .maybeSingle(),
  )
  if (!contact) throw new RequestError('Contact unavailable.', 404)
  if (input.email !== contact.email)
    throw new RequestError('The address changed. Reload and review it first.', 409)
  validationAddress(contact)
  const suppression = () => db
      .from('colde_suppressions')
      .select('email')
      .eq('user_id', user.id)
      .eq('email', contact.email)
      .maybeSingle()
  if (checked(await suppression())) throw new RequestError('This contact opted out.', 409)
  if (contact.verification && verificationStatus(contact.verification) !== 'expired')
    return { verification: contact.verification }
  await enforceRateLimit(db, contact.id, 'verify_once', 1, 60)
  await enforceRateLimit(db, 'validation', provider.id, provider.perSecond, 1)
  await enforceRateLimit(db, 'validation', provider.id + '_daily', provider.daily, 86400)
  // Count authorized attempts independently of delivery usage. No raw mailbox in the audit.
  checked(await db.from('colde_audit').insert({
    user_id: user.id, record_id: contact.id, action: 'validation_attempt_' + provider.id,
  }))
  // A correction or opt-out may have arrived during quota reservation.
  const [excluded, current] = await Promise.all([
    suppression(),
    db.from('colde_contacts').select('id').eq('user_id', user.id).eq('id', contact.id)
      .eq('email', contact.email).eq('reviewed_at', contact.reviewed_at).maybeSingle(),
  ])
  if (checked(excluded)) throw new RequestError('This contact opted out.', 409)
  if (!checked(current)) throw new RequestError('This contact changed. Reload and check the record.', 409)
  const status = await assessMailbox(contact, provider)
  const verification = { provider: provider.name, status, checked_at: new Date().toISOString() }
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
