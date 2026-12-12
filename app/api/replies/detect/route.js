import { actor, checked, RequestError, route } from '@/lib/recovery/api'
import { cronAuthorized } from '@/lib/recovery/security.mjs'
import { createAdminClient } from '@/lib/supabase/admin'
import { loadSender, accessToken } from '@/lib/recovery/sender'
import { canCheckReplies, hasReply, metadataUrl, replySyncEnabled } from '@/lib/recovery/replies.mjs'
import { requireSenderAccess } from '@/lib/recovery/sender-access.mjs'
export const POST = route(async (request) => {
  const cron = cronAuthorized(request)
  const ctx = cron ? { db: createAdminClient() } : await actor('reply_sync', 4)
  if (!replySyncEnabled()) {
    if (cron) return { reason: 'reply_sync_disabled', checked: 0 }
    throw new RequestError(
      'Gmail metadata access is disabled. You can mark individual replies in the email log.',
      409,
    )
  }
  const { db, user } = ctx
  let q = db
    .from('colde_jobs')
    .select('id,user_id,thread_id,email,message_id,email_log_id')
    .eq('status', 'sent')
    .not('campaign_id', 'is', null)
    .not('email_log_id', 'is', null)
    .not('message_id', 'is', null)
    .not('thread_id', 'is', null)
    .eq('replied', false)
    .order('reply_attempt_at', { nullsFirst: true })
    .order('sync_at', { nullsFirst: true })
    .order('id')
    .limit(8)
  if (user) q = q.eq('user_id', user.id)
  const jobs = checked(await q)
  let repliesFound = 0,
    failed = 0,
    skipped = 0,
    attempted = 0
  const started = Date.now()
  for (const job of jobs) {
    if (Date.now() - started > 18000) break
    attempted++
    // Rotate inaccessible threads without marking a successful metadata check.
    checked(
      await db
        .from('colde_jobs')
        .update({ reply_attempt_at: new Date().toISOString() })
        .eq('id', job.id)
        .eq('user_id', job.user_id),
    )
    try {
      if (cron) {
        const owner = checked(await db.from('profiles').select('role').eq('id', job.user_id).maybeSingle())
        if (!owner || owner.role === 'suspended') throw new RequestError('Account unavailable.', 403)
      }
      await requireSenderAccess(db, job.user_id)
      const sender = await loadSender(db, job.user_id)
      const log = checked(await db.from('emails_sent').select('sent_at')
        .eq('user_id', job.user_id).eq('id', job.email_log_id).eq('status', 'sent').maybeSingle())
      if (!canCheckReplies(sender, log?.sent_at))
        throw new RequestError('This thread requires manual reply recording.', 409)
      const url = metadataUrl(job)
      // A scheduled check and a manual check may start with the same pending receipt.
      // Reserve before Google access so only one of them reads and reports this reply.
      if (!checked(await db.rpc('colde_rate', {
        p_bucket: job.user_id + ':reply:' + job.id, p_max: 1, p_seconds: 60,
      }))) {
        skipped++
        continue
      }
      const token = await accessToken(db, job.user_id, sender)
      const res = await fetch(
        url,
        {
          redirect: 'error',
          headers: { Authorization: 'Bearer ' + token },
          signal: AbortSignal.timeout(5000),
        },
      )
      if (!res.ok)
        throw new RequestError('Mailbox sync failed. Check Gmail authorization.', 502)
      const thread = await res.json()
      if (thread.id !== job.thread_id || !thread.messages?.some(m => m.id === job.message_id && m.labelIds?.includes('SENT')))
        throw new RequestError('Gmail receipt mismatch.', 409)
      const replied = hasReply(thread, job)
      checked(await db.rpc('colde_sync_reply', { p_job: job.id, p_replied: replied }))
      if (replied) repliesFound++
    } catch (error) {
      if (error.code?.startsWith('DATABASE')) throw error
      failed++
    }
  }
  if (user && failed && failed === attempted)
    throw new RequestError(
      'No threads could be checked. Earlier connections need manual reply recording. Check Gmail access in Settings.',
      409,
    )
  return { checked: attempted - failed - skipped, skipped, failed, repliesFound }
})
