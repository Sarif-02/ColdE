import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
} from '@/lib/recovery/api'
import { executeTask } from '@/lib/recovery/tasks'
import { requireAccess } from '@/lib/recovery/beta.mjs'

export const POST = route(async (request) => {
  const { user, db } = await actor()
  await requireAccess(db, user.id)
  const { linkId, taskId } = await jsonBody(request, 12000)
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(linkId))
    throw new RequestError('Select a saved portfolio link.')
  let id = taskId
  if (id) {
    const row = checked(
      await db
        .from('portfolio_links')
        .select('id')
        .eq('user_id', user.id)
        .eq('id', linkId)
        .eq('scan_task_id', id)
        .maybeSingle(),
    )
    if (!row)
      throw new RequestError('This portfolio scan is no longer current.', 409)
  } else {
    const queued = checked(
      await db.rpc('colde_queue_portfolio', {
        p_user: user.id,
        p_link: linkId,
        p_url: null,
        p_label: null,
        p_description: null,
        p_highlight: null,
      }),
    )
    if (queued.missing)
      throw new RequestError('Portfolio link unavailable.', 404)
    if (queued.limited)
      throw new RequestError('Scan limit reached. Try again in a minute.', 429)
    id = queued.taskId
  }
  const run = await executeTask(db, id)
  if (run?.failure) throw run.failure
  return { taskId: id, summary: run?.result?.summary }
})
