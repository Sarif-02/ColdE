'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import plans from '@/lib/recovery/plans.json'
import BetaInvite from './BetaInvite'

export default function Billing() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/billing', {signal: controller.signal})
      .then(async response => {
        const result = await response.json()
        if (!response.ok) throw Error(result.error)
        setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Could not check access. Refresh to try again.')
      })
    return () => controller.abort()
  }, [])
  const sub = data?.subscription
  return (
    <div className="workspace-view">
      <header className="page-header">
        <h1 className="page-title">Billing and beta access</h1>
        <p>The invited beta is free. Paid plans are not active.</p>
      </header>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p role="status">Checking access…</p>}
      {data && <>
        <section className="card work-page">
          <h2 className="section-title">{data.ownerTest ? 'Owner access' : sub.plan || 'Invitation required'} · {sub.status}</h2>
          {sub.expires_at && <p>Access end date · {new Date(sub.expires_at).toLocaleString()}</p>}
          {data.access && data.beta && <>
            <p>One active campaign. Discovery and drafting only. Delivery is disabled.</p>
            <p>Today · {data.beta.discovery.used} of {data.beta.discovery.limit} discovery pages · {data.beta.ai.used} of {data.beta.ai.limit} AI drafts and scans. Resets at 00:00 UTC.</p>
          </>}
          {data.access ? <Link href="/dashboard">Open workspace</Link> :
            <p>Need an invitation or renewal? <Link href="/support">Contact support</Link>.</p>}
        </section>
        {!data.access && sub.status==='pending' && <BetaInvite />}
      </>}
      <section className="card work-page">
        <h2 className="section-title">Future plans</h2>
        {plans.map(p => <p key={p.id}><strong>{p.name}</strong> · ${p.price}/month · {p.emails} emails · {p.campaigns || 'Unlimited'} active campaigns</p>)}
      </section>
    </div>
  )
}
