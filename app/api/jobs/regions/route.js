import { checked, RequestError, route } from '@/lib/recovery/api'
import { createAdminClient } from '@/lib/supabase/admin'
import { cronAuthorized } from '@/lib/recovery/security.mjs'
import { pendingRegions } from '@/lib/recovery/region-catalog.mjs'

export const GET = route(async request => {
  if (!cronAuthorized(request)) throw new RequestError('Worker authorization required.', 401)
  return pendingRegions(checked(await createAdminClient().rpc('colde_pending_regions')))
})
