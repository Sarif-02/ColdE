import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
} from '@/lib/recovery/api'
import { normalizePortfolio } from '@/lib/recovery/portfolio.mjs'
import { createClient } from '@/lib/supabase/server'
import { requireAccess } from '@/lib/recovery/beta.mjs'

export const POST = route(async (request) => {
  const { db, user } = await actor()
  await requireAccess(db, user.id)
  const input = await jsonBody(request, 12000)
  const url = normalizePortfolio(input.url)
  if (
    ![input.label, input.description, input.highlight].every(
      (v) => v == null || (typeof v === 'string' && v.length <= 2000),
    )
  )
    throw new RequestError('Keep each portfolio note under 2,001 characters.')
  const { data, error } = await db.rpc('colde_queue_portfolio', {
    p_user: user.id,
    p_url: url,
    p_label: input.label || 'Portfolio',
    p_description: input.description || '',
    p_highlight: input.highlight || '',
    p_link: null,
  })
  if (error?.code === 'PGRST202') {
    // Preserve the core link on the original schema with the owner's RLS session.
    const session = await createClient()
    const existing = checked(
      await session
        .from('portfolio_links')
        .select('id')
        .eq('user_id', user.id)
        .eq('url', url)
        .limit(1)
        .maybeSingle(),
    )
    if (existing)
      throw new RequestError('This portfolio URL is already saved.', 409)
    const row = checked(
      await session
        .from('portfolio_links')
        .insert({ user_id: user.id, url, label: input.label || 'Portfolio' })
        .select('id')
        .single(),
    )
    return {
      ...row,
      warning:
        'Link saved. Notes and scans require the ColdE database migrations. After recovery, rescan this link.',
    }
  }
  checked({ data, error })
  if (data.duplicate)
    throw new RequestError('This portfolio URL is already saved.', 409)
  if (data.limited)
    throw new RequestError('Scan limit reached. Try again in a minute.', 429)
  return data
})
