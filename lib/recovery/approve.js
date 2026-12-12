import { actor, checked, jsonBody, route, RequestError, markets } from './api'
import { emailAddress } from './contacts.mjs'
import { createHash } from 'node:crypto'
import { requireAccess } from './beta.mjs'

export const approveMessages = route(async (request) => {
  const { user, db } = await actor('approve_messages', 10)
  if (await requireAccess(db, user.id) === 'beta')
    throw new RequestError('Free beta includes draft review only. Sending is disabled.', 403)
  const input = await jsonBody(request)
  if (
    input.approved !== true ||
    typeof input.subject !== 'string' ||
    !input.subject.trim() ||
    input.subject.length > 250 ||
    /[\r\n]/.test(input.subject) ||
    typeof input.body !== 'string' ||
    !input.body.trim() ||
    input.body.length > 16000
  )
    throw new RequestError('Preview and approve a subject and message first.')
  if (!['requested_information', 'client_service'].includes(input.purpose))
    throw new RequestError('Choose the authorized purpose of this message.')
  const addresses = input.emails || [input.recipientEmail]
  if (
    !Array.isArray(addresses) ||
    addresses.length < 1 ||
    addresses.length > 50
  )
    throw new RequestError('Select 1 to 50 recipients.')
  let emails
  try {
    emails = [...new Set(addresses.map(emailAddress))]
  } catch (error) {
    throw new RequestError(error.message)
  }
  const contacts = checked(
    await db
      .from('colde_contacts')
      .select('id,email,reviewed_at,permission,country')
      .eq('user_id', user.id)
      .in('email', emails),
  )
  if (
    contacts.length !== emails.length ||
    contacts.some(
      (c) =>
        !c.permission ||
        !(Date.parse(c.reviewed_at) > Date.now() - 180 * 86400000) ||
        !markets().includes(c.country),
    )
  )
    throw new RequestError(
      'Review every recipient in Contacts and confirm the country is enabled.',
      422,
    )
  const suppressed = checked(
    await db
      .from('colde_suppressions')
      .select('email')
      .eq('user_id', user.id)
      .in('email', emails),
  )
  if (suppressed.length)
    throw new RequestError('A selected recipient has opted out.', 422)
  let campaignId = input.campaignId || null
  if (input.parentJob) {
    const due = checked(await db.rpc('colde_followups', { p_user: user.id }))
    if (
      emails.length !== 1 ||
      !due.some((j) => j.id === input.parentJob && j.email === emails[0])
    )
      throw new RequestError('Follow-up is no longer eligible.', 409)
    campaignId = checked(
      await db
        .from('colde_jobs')
        .select('campaign_id')
        .eq('id', input.parentJob)
        .eq('user_id', user.id)
        .single(),
    ).campaign_id
  }
  if (
    campaignId &&
    !checked(
      await db
        .from('campaigns')
        .select('id')
        .eq('user_id', user.id)
        .eq('id', campaignId)
        .maybeSingle(),
    )
  )
    throw new RequestError('Campaign unavailable.', 404)
  if (input.draftTaskId) {
    const draft = checked(await db.from('colde_tasks').select('id,campaign_id')
      .eq('user_id', user.id).eq('id', input.draftTaskId).eq('kind', 'draft')
      .eq('status', 'completed').maybeSingle())
    if (draft?.campaign_id && draft.campaign_id !== campaignId)
      throw new RequestError('Generate a new preview after changing the campaign.',422)
    if (!draft) throw new RequestError('Select a completed draft from this workspace.', 422)
  }
  const jobs = contacts.map((c) => ({
    user_id: user.id,
    campaign_id: campaignId,
    draft_task_id: input.draftTaskId || null,
    parent_job: input.parentJob || null,
    contact_id: c.id,
    purpose: input.purpose,
    email: c.email,
    subject: input.subject.trim(),
    body: input.body.trim(),
    idempotency_key: createHash('sha256')
      .update(
        JSON.stringify([
          campaignId,
          c.id,
          input.parentJob || null,
          campaignId ? null : [input.subject.trim(), input.body.trim()],
        ]),
      )
      .digest('hex'),
  }))
  const added = checked(
    await db
      .from('colde_jobs')
      .upsert(jobs, {
        onConflict: 'user_id,idempotency_key',
        ignoreDuplicates: true,
      })
      .select('id'),
  )
  return {
    success: true,
    added: added.length,
    duplicates: jobs.length - added.length,
    message:
      added.length +
      ' approved for processing. ' +
      (jobs.length - added.length) +
      ' already queued.',
  }
})
