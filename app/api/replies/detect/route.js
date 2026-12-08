import { actor, checked, RequestError, route } from '@/lib/recovery/api'
import { cronAuthorized } from '@/lib/recovery/security.mjs'
import { createAdminClient } from '@/lib/supabase/admin'
import { loadSender, accessToken } from '@/lib/recovery/sender'
import { hasReply } from '@/lib/recovery/replies.mjs'
export const POST = route(async (request) => {
  const cron = cronAuthorized(request)
  const ctx = cron ? { db: createAdminClient() } : await actor('reply_sync', 4)
  if (process.env.GMAIL_REPLY_SYNC !== 'true') {
    if (cron) return { reason: 'reply_sync_disabled', checked: 0 }
    throw new RequestError(
      'Gmail metadata access is disabled. You can mark individual replies in the email log.',
      409,
    )
  }
  const { db, user } = ctx
  let q = db
    .from('colde_jobs')
    .select('id,user_id,thread_id,email,message_id')
    .eq('status', 'sent')
    .not('thread_id', 'is', null)
    .eq('replied', false)
    .order('sync_at', { nullsFirst: true })
    .limit(8)
  if (user) q = q.eq('user_id', user.id)
  const jobs = checked(await q)
  let repliesFound = 0
  for (const job of jobs) {
    const sender = await loadSender(db, job.user_id)
    if (
      sender.provider !== 'gmail' ||
      !sender.secrets.scope
        ?.split(' ')
        .includes('https://www.googleapis.com/auth/gmail.metadata')
    )
      throw new RequestError(
        'Reconnect Gmail with approved metadata permission.',
        409,
      )
    const token = await accessToken(db, job.user_id, sender)
    const res = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/threads/' +
        encodeURIComponent(job.thread_id) +
        '?format=metadata&metadataHeaders=From',
      {
        headers: { Authorization: 'Bearer ' + token },
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!res.ok)
      throw new RequestError(
        'Mailbox sync failed. Check Gmail authorization.',
        502,
      )
    const replied = hasReply(await res.json(), job)
    checked(
      await db.rpc('colde_sync_reply', { p_job: job.id, p_replied: replied }),
    )
    if (replied) repliesFound++
  }
  return { checked: jobs.length, repliesFound }
})
