import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
} from '@/lib/recovery/api'
export const POST = route(async (request) => {
  const { db, user, profile } = await actor('admin_account', 15)
  if (profile.role !== 'admin')
    throw new RequestError('Admin access required.', 403)
  const { id, role, daily_limit: limit } = await jsonBody(request)
  if (id === user.id && role && role !== 'admin')
    throw new RequestError('Another administrator must change your role.')
  let update
  if (['admin', 'suspended', 'user'].includes(role)) update = { role }
  else if (Number.isInteger(limit) && limit > 0 && limit <= 1500)
    update = { daily_limit: limit }
  else throw new RequestError('Invalid account change.')
  checked(
    await db.from('profiles').update(update).eq('id', id).select('id').single(),
  )
  return { success: true }
})
