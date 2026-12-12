'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function BetaInvite() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function redeem(event) {
    event.preventDefault()
    const code = new FormData(event.currentTarget).get('code').trim()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/beta/redeem', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      router.push('/dashboard')
      router.refresh()
    } catch (err) {
      setError(err.message || 'Could not redeem this invitation.')
      setBusy(false)
    }
  }
  return <section className="card">
    <h2 className="section-title">Redeem an invitation</h2>
    <p>Use the email address you were invited with. Codes expire after seven days.</p>
    <form className="recovery-form" onSubmit={redeem}>
      <label>Invitation code<input name="code" className="input" autoComplete="off" maxLength={50} required /></label>
      <button className="btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Activate free beta'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
  </section>
}
