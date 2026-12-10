'use client'
import { useEffect, useState } from 'react'
import plans from '@/lib/recovery/plans.json'
export default function Billing() {
  const [sub, setSub] = useState(null),
    [msg, setMsg] = useState('Loading subscription…'),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    fetch('/api/billing')
      .then(async (r) => {
        const d = await r.json()
        if (!r.ok) throw Error(d.error)
        if (live) {
          setSub({ ...d.subscription, ownerTest: d.ownerTest })
          setMsg('')
        }
      })
      .catch((e) => live && setMsg(e.message))
    return () => {
      live = false
    }
  }, [])
  async function open(action, plan) {
    setBusy(true)
    setMsg('')
    try {
      const r = await fetch('/api/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, plan }),
      })
      const d = await r.json()
      if (!r.ok) throw Error(d.error)
      if (d.updated) {
        setSub({ ...sub, plan })
        setMsg('Trial plan updated.')
        setBusy(false)
      } else window.location.assign(d.url)
    } catch (e) {
      setMsg(e.message)
      setBusy(false)
    }
  }
  return (
    <div className="workspace-view">
      <header className="page-header">
        <h1 className="page-title">Billing</h1>
        <p>Plans include a 14-day trial.</p>
      </header>
      {sub && (
        <p>
          {sub.plan} · {sub.ownerTest ? 'Owner test access' : sub.status} · Current period ends{' '}
          {new Date(sub.expires_at).toLocaleDateString()}
        </p>
      )}
      {msg && (
        <p role="status" className="alert alert-info">
          {msg}
        </p>
      )}
      <section className="card">
        <h2 className="section-title">Plans</h2>
        {plans.map((p) => (
          <p key={p.id}>
            <strong>{p.name}</strong> · ${p.price}/month · {p.emails} emails ·{' '}
            {p.campaigns || 'Unlimited'} active campaigns{' '}
            <button
              disabled={busy}
              className="btn-secondary"
              onClick={() => open('checkout', p.id)}
            >
              Choose {p.name}
            </button>{' '}
            {sub?.status === 'trialing' && sub.plan !== p.id && (
              <button
                className="btn-secondary"
                disabled={busy}
                onClick={() => open('trial_plan', p.id)}
              >
                Try {p.name}
              </button>
            )}
          </p>
        ))}
        <button
          disabled={busy}
          className="btn-secondary"
          onClick={() => open('portal')}
        >
          Manage subscription
        </button>
      </section>
    </div>
  )
}
