import { actor, checked, route } from '@/lib/recovery/api'
export const GET = route(async () => {
  const { db, user } = await actor()
  return {
    drafts: checked(await db.rpc('colde_followups', { p_user: user.id })),
  }
})
