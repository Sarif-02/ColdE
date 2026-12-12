'use client'
import { useEffect, useState } from 'react'

async function request(page, body) {
  const response = await fetch('/api/admin/beta?page=' + page, body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

export default function BetaAccess() {
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [days, setDays] = useState('30')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [invite, setInvite] = useState(null)

  useEffect(() => {
    let live = true
    request(page).then(d => { if (live) setData(d) })
      .catch(e => { if (live) setNotice(e.message) })
    return () => { live = false }
  }, [page])

  async function change(action, id, email) {
    if (action !== 'invite' && !window.confirm(
      action === 'cancel' ? 'Cancel invitation ' + id.slice(0, 8) + '?' :
      action === 'revoke' ? 'Revoke beta access for ' + email + '?' :
      'Set beta access for ' + email + ' to expire in ' + days + ' days from now?',
    )) return
    setBusy(true)
    setNotice('')
    try {
      const result = await request(page, { action, id, email, days: Number(days) })
      if (result.code) setInvite({ ...result, email })
      else if (invite?.reference === id) setInvite(null)
      setNotice(result.code ? 'Code created. No email was sent.' : 'Access updated.')
      setData(await request(page))
    } catch (error) {
      setNotice(error.message + ' Refresh the list before retrying.')
    } finally {
      setBusy(false)
    }
  }

  function navigate(next) {
    setData(null)
    setPage(next)
  }

  return <div className="recovery-workspace" style={{ overflowWrap: 'anywhere' }}>
    <header className="page-header">
      <h1 className="page-title">Beta access</h1>
      <p>One active campaign per account. No sending or payment. Usage resets at midnight UTC.</p>
    </header>
    <section className="card">
      <h2 className="section-title">Invite a tester</h2>
      <p>Choose the duration for invitations and direct grants. Invitation codes expire after seven days.</p>
      <form className="recovery-form" onSubmit={e => {
        e.preventDefault()
        change('invite', undefined, new FormData(e.currentTarget).get('email'))
      }}>
        <label>Days of access<input className="input" type="number" required min="1" max="365"
          value={days} onChange={e => setDays(e.target.value)} /></label>
        <label>Email address<input name="email" className="input" type="email" required maxLength={254} /></label>
        <button className="btn-primary" disabled={busy}>Create invitation code</button>
      </form>
      {invite && <div className="alert alert-info">
        <p>Share privately with {invite.email} after approval. Have them register with this email, verify it, then enter the code on the Billing page.</p>
        <p>Reference {invite.reference.slice(0, 8)} · Copy this code now</p>
        <code>{invite.code}</code>
      </div>}
      {data && <details>
        <summary>My outstanding invitations ({data.invites.length}{data.invites.length === 100 && '+'})</summary>
        {data.invites.map(row => <p key={row.record_id}>
          {row.record_id.slice(0, 8)} · Created {new Date(row.happened_at).toLocaleString()}{' '}
          <button className="btn-secondary" disabled={busy} onClick={() => change('cancel', row.record_id)}>Cancel code</button>
        </p>)}
      </details>}
    </section>
    <p role="status">{notice || (!data ? 'Loading access records…' : '')}</p>
    <section className="card">
      <h2 className="section-title">Accounts</h2>
      <p>Grant access directly to a registered user with a confirmed email. Only direct grants can restore revoked or expired access.</p>
      {data?.users.map(({ id, email, role, subscription: sub, usage, self }) =>
        <article key={id} style={{ borderTop: '1px solid var(--line)', paddingBlock: '1rem' }}>
          <strong>{email || id}</strong> · {role} · {sub.plan || 'No plan'} · {sub.status}
          {sub.expires_at && <p>{sub.status === 'active' ? 'Expires' : 'Ended'} {new Date(sub.expires_at).toLocaleString()}</p>}
          {sub.plan === 'beta' && <p>
            Today · {usage.ai.used}/{usage.ai.limit} AI attempts · {usage.discovery.used}/{usage.discovery.limit} discovery pages
          </p>}
          {!self && role === 'user' && (!sub.plan || sub.plan === 'beta') &&
            <button className="btn-secondary" disabled={busy} onClick={() => change('grant', id, email)}>
              {sub.status === 'active' ? 'Reset duration' : 'Grant beta access'}
            </button>}
          {!self && sub.plan === 'beta' && sub.status === 'active' && <button className="btn-danger" disabled={busy}
            onClick={() => change('revoke', id, email)}>Revoke access</button>}
        </article>)}
      <button className="btn-secondary" disabled={busy || !page} onClick={() => navigate(page - 1)}>Previous</button>
      {' '}Page {page + 1}{' '}
      <button className="btn-secondary" disabled={busy || !data?.hasMore} onClick={() => navigate(page + 1)}>Next</button>
    </section>
  </div>
}
