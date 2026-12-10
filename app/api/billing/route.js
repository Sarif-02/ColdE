import {
  actor,
  checked,
  jsonBody,
  RequestError,
  route,
} from '@/lib/recovery/api'
import { billingProvider, planPrice, plans } from '@/lib/recovery/billing'
export const GET = route(async () => {
  const { db, user } = await actor()
  checked(await db.rpc('colde_trial', { p_user: user.id }))
  const pipeline = checked(await db.rpc('colde_workspace_pipeline', { p_user: user.id }))
  return {
    subscription: checked(
      await db
        .from('colde_subscriptions')
        .select('plan,status,expires_at')
        .eq('user_id', user.id)
        .single(),
    ),
    plans,
    ownerTest: pipeline.owner_test,
  }
})
export const POST = route(async (request) => {
  const { db, user } = await actor('billing', 6)
  const { plan, action } = await jsonBody(request)

  checked(await db.rpc('colde_trial', { p_user: user.id }))
  const sub = checked(
    await db
      .from('colde_subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .single(),
  )
  if (action === 'trial_plan' && plans.some((p) => p.id === plan)) {
    if (
      !checked(
        await db.rpc('colde_trial_plan', { p_user: user.id, p_plan: plan }),
      )
    )
      throw new RequestError('An unexpired trial is required.', 409)
    return { updated: true }
  }
  const stripe = billingProvider()
  const back = new URL('/dashboard/billing', process.env.NEXT_PUBLIC_APP_URL)
    .href
  if (action === 'portal') {
    if (!sub.customer_id)
      throw new RequestError(
        'Complete checkout before opening the portal.',
        409,
      )
    return {
      url: (
        await stripe.billingPortal.sessions.create({
          customer: sub.customer_id,
          return_url: back,
        })
      ).url,
    }
  }
  if (action !== 'checkout' || !planPrice(plan))
    throw new RequestError('Configure the test price for this plan.', 422)
  if (
    sub.subscription_id &&
    ['active', 'trialing', 'past_due'].includes(sub.status)
  )
    throw new RequestError(
      'Use the billing portal to change your subscription.',
      409,
    )
  const price = await stripe.prices.retrieve(planPrice(plan))
  if (
    price.livemode ||
    !price.active ||
    price.currency !== 'usd' ||
    price.recurring?.interval !== 'month' ||
    price.recurring.interval_count !== 1 ||
    price.unit_amount !== 100 * plans.find((p) => p.id === plan).price
  )
    throw new RequestError(
      'Test price does not match the advertised plan.',
      409,
    )
  const trialEnd = Math.floor(new Date(sub.expires_at).getTime() / 1000)
  if (
    sub.status === 'trialing' &&
    trialEnd > Date.now() / 1000 &&
    trialEnd < Date.now() / 1000 + 172805
  )
    throw new RequestError(
      'Your trial remains active. Open checkout after it ends to avoid shortening it.',
      409,
    )
  const reserve = await db.rpc('colde_checkout', {
    p_user: user.id,
    p_plan: plan,
  })
  if (reserve.error)
    throw new RequestError(
      'Complete your open checkout or let it expire before switching plans.',
      409,
    )
  let customer = sub.customer_id
  if (!customer) {
    customer = (
      await stripe.customers.create(
        { email: user.email, metadata: { colde_user: user.id } },
        { idempotencyKey: 'customer-' + user.id },
      )
    ).id
    checked(
      await db
        .from('colde_subscriptions')
        .update({ customer_id: customer })
        .eq('user_id', user.id)
        .is('customer_id', null),
    )
  }
  const session = await stripe.checkout.sessions.create(
    {
      mode: 'subscription',
      customer,
      expires_at: Math.floor(
        (new Date(
          checked(
            await db
              .from('colde_subscriptions')
              .select('checkout_until')
              .eq('user_id', user.id)
              .single(),
          ).checkout_until,
        ).getTime() -
          30000) /
          1000,
      ),
      line_items: [{ price: price.id, quantity: 1 }],
      client_reference_id: user.id,
      subscription_data: {
        metadata: { colde_user: user.id },
        ...(sub.status === 'trialing' && trialEnd > Date.now() / 1000 + 172800
          ? { trial_end: trialEnd }
          : {}),
      },
      success_url: back,
      cancel_url: back,
    },
    { idempotencyKey: 'checkout-' + reserve.data },
  )
  return { url: session.url }
})
