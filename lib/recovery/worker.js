import { senderKeyConfigured } from './security.mjs'
import { checked, markets } from './result.mjs'
import { evaluateSchedule } from './schedule.mjs'
import { prepareDelivery } from './sender.js'
import { optoutUrl } from './unsubscribe.js'
import { subscriptionFor } from './beta.mjs'

export async function workOne(db, user, campaign, dry, instant = new Date()) {
  const schedule = campaign
    ? evaluateSchedule(campaign, instant)
    : { reason: 'eligible', localDate: instant.toISOString().slice(0, 10) }
  if (schedule.reason !== 'eligible') return schedule.reason
  if (
    !senderKeyConfigured() ||
    !process.env.UNSUBSCRIBE_SECRET ||
    !process.env.NEXT_PUBLIC_APP_URL
  )
    return 'sender_configuration_missing'
  if (!markets().length) return 'country_policy_missing'
  const sub = await subscriptionFor(db, user)
  if (sub.status !== 'active') return 'subscription_required'
  if (sub.plan === 'beta') return 'beta_delivery_disabled'
  const result = checked(
    await db.rpc('colde_claim', {
      p_user: user,
      p_campaign: campaign?.id || null,
      p_local_day: schedule.localDate,
      p_markets: markets(),
      p_dry: dry,
    }),
  )
  if (dry && result.reason === 'claimed')
    throw Error('Unexpected dry-run claim')
  if (result.reason !== 'claimed') return result.reason
  return deliverClaim(db, user, campaign, schedule, result.job, markets())
}

export async function workMailboxTest(db, jobId) {
  const result = checked(await db.rpc('colde_claim_mailbox_test', { p_job: jobId }))
  if (result.reason !== 'claimed') return result.reason
  return deliverClaim(db, result.job.user_id, null, null, result.job, ['ZZ'], true)
}

async function deliverClaim(db, user, campaign, schedule, job, allowedCountries, refreshGmail = false) {
  const args = { p_job: job.id, p_lease: job.lease }
  let deliver
  try {
    const link = optoutUrl(user, job.email)
    deliver = await prepareDelivery(db, {
      ...job,
      body: job.body + '\n\nStop messages from this sender: ' + link,
    }, refreshGmail)
  } catch (error) {
    const reason = [
      'sender_token_expired',
      'sender_refresh_failed',
      'sender_scope_missing',
    ].includes(error.code)
      ? error.code
      : 'sender_unavailable'
    checked(
      await db.rpc('colde_release', {
        ...args,
        p_reason: reason,
      }),
    )
    return reason
  }
  if (campaign) {
    const current = checked(
      await db
        .from('campaigns')
        .select('*')
        .eq('id', campaign.id)
        .eq('user_id', user)
        .maybeSingle(),
    )
    const state = current && evaluateSchedule(current)
    if (
      !state ||
      state.reason !== 'eligible' ||
      state.localDate !== schedule.localDate
    ) {
      checked(
        await db.rpc('colde_release', {
          ...args,
          p_reason: 'schedule_changed',
        }),
      )
      return 'schedule_changed'
    }
  }
  if (
    !checked(await db.rpc('colde_dispatch', { ...args, p_markets: allowedCountries }))
  )
    return 'eligibility_changed'
  let receipt
  try {
    receipt = await deliver()
    checked(
      await db.rpc('colde_finish', {
        ...args,
        p_message: receipt.message,
        p_thread: receipt.thread,
      }),
    )
  } catch (error) {
    if (
      [
        'delivery_rejected',
        'sender_token_expired',
        'sender_provider_restricted',
        'sender_quota_reached',
      ].includes(error.code)
    ) {
      checked(await db.rpc('colde_rejected', { ...args, p_reason: error.code }))
      return error.code
    }
    checked(
      await db
        .from('colde_jobs')
        .update({
          status: 'uncertain',
          reason: receipt
            ? 'receipt_recording_failed'
            : 'provider_outcome_unknown',
          ...(receipt && {
            message_id: receipt.message,
            thread_id: receipt.thread,
          }),
        })
        .eq('id', job.id)
        .eq('lease', job.lease)
        .eq('status', 'dispatching'),
    )
    return receipt ? 'receipt_recording_failed' : 'provider_outcome_unknown'
  }
  return 'sent'
}
