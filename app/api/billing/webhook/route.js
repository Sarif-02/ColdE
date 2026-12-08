import { createAdminClient } from '@/lib/supabase/admin'
import { billingProvider, plans, planPrice } from '@/lib/recovery/billing'
export async function POST(request) {
  let event, stripe
  try {
    stripe = billingProvider()
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get('stripe-signature'),
      process.env.STRIPE_WEBHOOK_SECRET,
    )
  } catch {
    return Response.json(
      { error: 'Invalid webhook configuration or signature.' },
      { status: 400 },
    )
  }
  if (event.livemode)
    return Response.json({ error: 'Test mode required.' }, { status: 400 })
  if (
    ![
      'customer.subscription.created',
      'customer.subscription.updated',
      'customer.subscription.deleted',
    ].includes(event.type)
  )
    return Response.json({ received: true })
  try {
    const sub = await stripe.subscriptions.retrieve(event.data.object.id)
    const item = sub.items.data[0]
    const plan = plans.find((p) => planPrice(p.id) === item?.price?.id)
    if (!plan || !sub.metadata.colde_user)
      return Response.json({ error: 'Unmapped subscription.' }, { status: 422 })
    const end =
      item.current_period_end || sub.current_period_end || sub.ended_at
    const { error } = await createAdminClient().rpc('colde_billing_event', {
      p_id: event.id,
      p_created: event.created,
      p_user: sub.metadata.colde_user,
      p_plan: plan.id,
      p_status: sub.status,
      p_end: new Date(end * 1000).toISOString(),
      p_customer: sub.customer,
      p_subscription: sub.id,
    })
    if (error) throw Error()
    return Response.json({ received: true })
  } catch {
    return Response.json(
      { error: 'Webhook persistence unavailable. Retry.' },
      { status: 503 },
    )
  }
}
