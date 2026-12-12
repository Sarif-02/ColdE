import { actor, checked, RequestError, route } from '@/lib/recovery/api'
import { createAdminClient } from '@/lib/supabase/admin'
import { cronAuthorized } from '@/lib/recovery/security.mjs'
import { executeTask } from '@/lib/recovery/tasks'
export const POST = route(async (request) => {
  if (!cronAuthorized(request))
    throw new RequestError('Worker authorization required.', 401)
  const db = createAdminClient(),
    started = Date.now(),
    processed = []
  checked(await db.rpc('colde_expire_tasks'))
  await Promise.all([1,2,3].map(async () => checked(await db.rpc('colde_queue_discovery',{p_campaign:null}))))
  for (let i = 0; i < 5 && Date.now() - started < 18000; i++) {
    const run = await executeTask(db)
    if (!run) break
    processed.push({ id: run.id, completed: !run.failure })
  }
  checked(await db.from('colde_worker_health').upsert({ worker: 'tasks', ran_at: new Date().toISOString(), processed: processed.length }))
  return { processed }
})
export const GET = route(async (request) => {
  const { db, user } = await actor()
  const id = new URL(request.url).searchParams.get('id')
  let q = db
    .from('colde_tasks')
    .select(
      id ? 'id,kind,status,reason,result' : 'id,kind,status,reason,created_at',
    )
    .eq('user_id', user.id)
  return {
    tasks: checked(
      await (id
        ? q.eq('id', id)
        : q.order('created_at', { ascending: false }).limit(25)),
    ),
  }
})
