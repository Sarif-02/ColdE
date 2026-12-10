import { createAdminClient } from '@/lib/supabase/admin'
import { jsonBody, RequestError, route } from '@/lib/recovery/api'
import { cronAuthorized } from '@/lib/recovery/security.mjs'
import { workMailboxTest } from '@/lib/recovery/worker'

export const POST = route(async (request) => {
  if (!cronAuthorized(request)) throw new RequestError('Operator authorization required.', 401)
  const { jobId } = await jsonBody(request, 256)
  if (typeof jobId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(jobId))
    throw new RequestError('Select an authorized mailbox test.')
  return { status: await workMailboxTest(createAdminClient(), jobId) }
})
