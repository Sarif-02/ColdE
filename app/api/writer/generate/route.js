import { actor, enforceRateLimit, jsonBody, RequestError, route } from '@/lib/recovery/api'
import { generateDraft } from '@/lib/recovery/draft'
import { submitTask } from '@/lib/recovery/tasks'
import { requireAccess } from '@/lib/recovery/beta.mjs'

const previewLimit = 10
const windowSeconds = 60
const localPreviewWindows = new Map()

function takeLocalPreviewSlot(userId) {
  const now = Date.now()
  for (const [id, window] of localPreviewWindows) {
    if (window.expires <= now) localPreviewWindows.delete(id)
  }
  const window = localPreviewWindows.get(userId) || {
    count: 0,
    expires: now + windowSeconds * 1000,
  }
  if (window.count >= previewLimit)
    throw new RequestError('Request limit reached. Try again later.', 429)
  window.count++
  localPreviewWindows.set(userId, window)
}

export const POST = route(async (request) => {
  const { db, user } = await actor()
  const plan = await requireAccess(db, user.id)
  const input = await jsonBody(request, 24000)
  const localPreview = plan !== 'beta' && process.env.NODE_ENV === 'development' && input.isPreview === true
  try {
    await enforceRateLimit(db, user.id, 'writer', previewLimit, windowSeconds)
  } catch (error) {
    // The original database predates the shared limiter and task queue.
    if (!localPreview || error.cause?.code !== 'PGRST202') throw error
    takeLocalPreviewSlot(user.id)
    return generateDraft(input)
  }
  try {
    return await submitTask(db, user.id, 'draft', input)
  } catch (error) {
    const cause = error.cause
    if (!localPreview || cause?.code !== 'PGRST205' ||
      !cause.message?.includes("'public.colde_tasks'")) throw error
    return generateDraft(input)
  }
})
