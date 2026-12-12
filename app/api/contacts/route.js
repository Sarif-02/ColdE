import {
  actor,
  checked,
  jsonBody,
  route,
  RequestError,
  markets,
} from '@/lib/recovery/api'
import { verificationStatus } from '@/lib/recovery/verification.mjs'
import { contactRecord } from '@/lib/recovery/contacts.mjs'

import { linkBusiness } from '@/lib/recovery/imports'
import { submitTask } from '@/lib/recovery/tasks'
import { requireAccess } from '@/lib/recovery/beta.mjs'
export const GET = route(async (request) => {
  const { user, db } = await actor()
  const params = new URL(request.url).searchParams
  const page = Math.max(0, Number(params.get('page')) || 0)
  if (!Number.isSafeInteger(page) || page > 100000)
    throw new RequestError('Invalid contact page.')
  let q = db
    .from('colde_contacts')
    .select(
      'id,email,business,business_id,country,source,kind,reviewed_at,refreshed_at,permission,verification,colde_businesses(colde_campaign_businesses(campaign_id))',
    )
    .eq('user_id', user.id)
    .neq('country', 'ZZ')
    .order('refreshed_at', { ascending: false })
    .order('id')
  if (params.get('id')) q = q.eq('id', params.get('id'))
  const rows = checked(await q.range(page * 50, page * 50 + 50)),
    visible = rows.slice(0, 50)
  const suppressed = visible.length
    ? checked(
        await db
          .from('colde_suppressions')
          .select('email')
          .eq('user_id', user.id)
          .in(
            'email',
            visible.map((c) => c.email),
          ),
      )
    : []
  const excluded = new Set(suppressed.map((c) => c.email)),
    allowed = markets()
  const location = params.has('id') && visible[0]?.business_id
    ? checked(await db.from('colde_businesses').select('city')
        .eq('user_id',user.id).eq('id',visible[0].business_id).maybeSingle())
    : null
  return {
    location,
    hasMore: rows.length > 50,
    contacts: visible.map(({ permission, colde_businesses, ...row }) => {
      const eligibility = excluded.has(row.email)
        ? 'suppressed'
        : !row.reviewed_at || !permission
          ? 'needs_review'
          : Date.parse(row.reviewed_at) <= Date.now() - 180 * 86400000
            ? 'review_expired'
            : !allowed.includes(row.country)
              ? 'country_not_enabled'
              : 'eligible'
      const campaignIds = colde_businesses?.colde_campaign_businesses?.map(link=>link.campaign_id) || []
      return { ...row, eligibility, campaignIds, verificationStatus:verificationStatus(row.verification) }
    }),
  }
})
export const POST = route(async (request) => {
  const { user, db } = await actor('import', 12)
  await requireAccess(db, user.id)
  const input = await jsonBody(request)
  return submitTask(db, user.id, 'contact_import', input)
})
export const PATCH = route(async (request) => {
  const { user, db } = await actor('review')
  const input = await jsonBody(request)
  const row = checked(
    await db
      .from('colde_contacts')
      .select('email')
      .eq('id', input.id)
      .eq('user_id', user.id)
      .maybeSingle(),
  )
  if (!row) throw new RequestError('Contact unavailable.', 404)
  if (input.action === 'suppress') {
    checked(
      await db.rpc('colde_suppress', {
        p_user: user.id,
        p_email: row.email,
        p_reason: 'manual_opt_out',
      }),
    )
  } else if (input.action === 'approve') {
    await requireAccess(db, user.id)
    if (
      !input.relationshipConfirmed ||
      typeof input.permission !== 'string' ||
      input.permission.trim().length < 12 ||
      input.permission.length > 500
    )
      throw new RequestError(
        'Confirm the business relationship and record evidence of permission.',
      )
    if (
      checked(
        await db
          .from('colde_suppressions')
          .select('email')
          .eq('user_id', user.id)
          .eq('email', row.email)
          .maybeSingle(),
      )
    )
      throw new RequestError('This contact has opted out.', 409)
    checked(
      await db
        .from('colde_contacts')
        .update({
          reviewed_at: new Date().toISOString(),
          permission: input.permission.trim(),
        })
        .eq('id', input.id)
        .eq('user_id', user.id),
    )
  } else if (input.action === 'correct') {
    let values
    try {
      values = contactRecord(input)
    } catch (error) {
      throw new RequestError(error.message)
    }
    checked(
      await db
        .from('colde_contacts')
        .update({
          ...(await linkBusiness(db, user.id, values, input.businessId)),
          reviewed_at: null,
          permission: null,verification:null,
          refreshed_at: new Date().toISOString(),
        })
        .eq('user_id', user.id)
        .eq('id', input.id),
    )
  } else throw new RequestError('Unknown review action.')
  return { success: true }
})
export const DELETE = route(async (request) => {
  const { user, db } = await actor('contact_delete')
  const { id } = await jsonBody(request)
  checked(
    await db.rpc('colde_delete_contact', { p_user: user.id, p_contact: id }),
  )
  return { success: true }
})
