import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { markets } from '../lib/recovery/result.mjs'
const source = file => readFileSync(new URL('../' + file,import.meta.url),'utf8')
test('beta entry points explain access and remove checkout and trial claims', () => {
  for(const file of ['app/page.jsx','app/(auth)/signup/page.jsx','app/(auth)/login/page.jsx','components/landing/PublicHeader.jsx','components/landing/CampaignGuide.jsx','app/dashboard/billing/page.jsx']) {
    const text=source(file)
    assert.doesNotMatch(text,/free trial|14 days|manage subscription|checkout/i)
    assert.match(text,/beta|invit/i)
  }
  for(const page of ['privacy','terms','acceptable-use','support']) assert.ok(source('app/page.jsx').includes('/'+page))
  assert.match(source('app/dashboard/billing/page.jsx'),/<BetaInvite/)
})
test('India cannot be activated for scheduled tests via the deployment list', () => {
  const old=process.env.APPROVED_DELIVERY_COUNTRIES
  try {
    process.env.APPROVED_DELIVERY_COUNTRIES='IN,US'
    assert.deepEqual(markets(),['US'])
  } finally {
    if(old==null) delete process.env.APPROVED_DELIVERY_COUNTRIES
    else process.env.APPROVED_DELIVERY_COUNTRIES=old
  }
})
