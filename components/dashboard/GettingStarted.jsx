'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import { useAuth } from '@/hooks/useAuth'

export default function GettingStarted() {
  const {user} = useAuth()
  const [data, setData] = useState(null)
  const load = useCallback(async signal => {
    try {
      const r = await fetch('/api/billing',{signal})
      if (!r.ok) throw Error()
      const status = await r.json()
      if (!signal.aborted) setData(status)
    } catch {
      if (!signal.aborted) setData({error:true})
    }
  }, [])
  useWorkspaceLoad(load, Boolean(user))
  if (!data) return <p role="status">Checking workspace access…</p>
  if (data.error) return <p role="alert">Access unavailable. <Link href="/dashboard/billing">Check again</Link></p>
  if (!data.access) return <section className="card work-page">
    <h2 className="section-title">Activate your workspace</h2>
    <p>Access is {data.subscription.status}. Sign in with your verified invitation address. Enter your code under Billing or ask the administrator for access.</p>
    <div className="work-actions"><Link className="btn-primary" href="/dashboard/billing">Open beta access</Link><Link href="/support">Request help</Link></div>
  </section>
  if (!data.beta) return null
  return <section className="card work-page">
    <h2 className="section-title">Your first campaign</h2>
    <ol className="beta-steps">
      <li><Link href="/dashboard/portfolio">Add a public portfolio</Link> and review the scan. You can also write a brief without a link.</li>
      <li><Link href="/dashboard/campaigns/new">Create a campaign</Link>. Choose a category, country and installed city. Choose Once to save possible website opportunities.</li>
      <li><Link href="/dashboard/discovery">Review matches</Link>. Check website evidence, look up general contacts or import your authorized CSV. Record permission only where documented.</li>
      <li><Link href="/dashboard/emails">Preview a draft</Link> with AI or your own template. Check each detail before using it.</li>
      <li><Link href="/dashboard/campaigns">Monitor progress</Link>. The beta has no delivery. Future sending needs an authorized <Link href="/dashboard/settings">sender</Link>, country clearance and message approval.</li>
    </ol>
    <Link href="/dashboard/billing">View allowances and expiration</Link>
  </section>
}
