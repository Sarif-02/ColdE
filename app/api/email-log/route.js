import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
} from '@/lib/recovery/api'
export const POST = route(async (request) => {
  const { db, user } = await actor('log_event')
  const { id, action } = await jsonBody(request)
  if (!['replied', 'undo_reply', 'permanent_bounce'].includes(action))
    throw new RequestError('Unknown message action.')
  checked(
    await db.rpc('colde_log_event', {
      p_user: user.id,
      p_log: id,
      p_action: action,
    }),
  )
  return { success: true }
})
