import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

import { checked, RequestError } from './result.mjs'
export { checked, RequestError, markets } from './result.mjs'
export async function actor(action, limit = 60, seconds = 60) {
  const session = await createClient()
  const {
    data: { user },
  } = await session.auth.getUser()
  if (!user) throw new RequestError('Sign in to continue.', 401)
  const db = createAdminClient()
  const profile = checked(
    await db.from('profiles').select('role').eq('id', user.id).maybeSingle(),
  )
  if (!profile || profile.role === 'suspended')
    throw new RequestError('Account unavailable.', 403)
  if (action) await enforceRateLimit(db, user.id, action, limit, seconds)
  return { user, db, profile }
}
export async function enforceRateLimit(db, userId, action, limit, seconds) {
  if (
    !checked(
      await db.rpc('colde_rate', {
        p_bucket: userId + ':' + action,
        p_max: limit,
        p_seconds: seconds,
      }),
    )
  )
    throw new RequestError('Request limit reached. Try again later.', 429)
}
export async function jsonBody(request, max = 150000) {
  if (!request.headers.get('content-type')?.includes('application/json'))
    throw new RequestError('JSON required.', 415)
  const reader = request.body?.getReader()
  if (!reader) throw new RequestError('A request body is required.')
  const chunks = []
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    length += value.length
    if (length > max) {
      await reader.cancel()
      throw new RequestError('Request too large.', 413)
    }
    chunks.push(value)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString())
    if (!value || Array.isArray(value) || typeof value !== 'object')
      throw Error()
    return value
  } catch {
    throw new RequestError('Invalid JSON object.')
  }
}
export function route(fn) {
  return async (request) => {
    try {
      return Response.json(await fn(request), {
        headers: { 'Cache-Control': 'no-store' },
      })
    } catch (error) {
      const requestId = crypto.randomUUID()
      console.warn('ColdE request failed', {
        requestId,
        path: new URL(request.url).pathname,
        method: request.method,
        code: error.code || 'OPERATION_UNAVAILABLE',
        databaseCode: error.cause?.code,
      })
      return Response.json(
        {
          requestId,
          code: error.code || 'OPERATION_UNAVAILABLE',
          error:
            error instanceof RequestError
              ? error.message +
                (error.status >= 500 ? ' Reference ' + requestId : '')
              : 'Operation unavailable. Check configuration and try again. Reference ' +
                requestId,
        },
        {
          status: error.status || 503,
          headers: { 'Cache-Control': 'no-store', 'X-Request-Id': requestId },
        },
      )
    }
  }
}
