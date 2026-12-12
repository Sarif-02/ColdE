import { actor, checked, jsonBody, RequestError, route } from '@/lib/recovery/api'
import { lookupBusinessContacts } from '@/lib/recovery/contact-providers'
import { requireAccess } from '@/lib/recovery/beta.mjs'

export const POST = route(async (request) => {
  const { db, user } = await actor('contact_lookup', 20)
  await requireAccess(db, user.id)
  const { businessId } = await jsonBody(request)
  if (!businessId) return { results: [], message: 'Select a saved business to look up contacts.' }
  const business = checked(await db.from('colde_businesses')
    .select('id,user_id,name,country,city,source_id,provider,category')
    .eq('user_id', user.id).eq('id', businessId).maybeSingle())
  if (!business) throw new RequestError('Business unavailable.', 404)
  const results = await lookupBusinessContacts(db, business)
  return { results, availability:results.length?'available':'unavailable', message: results.length ? 'Review the source and mailbox before saving a contact.'
    : 'No licensed contact is available for this business. You can enter a contact from an authorized source.' }
})
