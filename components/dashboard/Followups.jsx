'use client'
import { useState } from 'react'
export default function Followups() {
  const [rows, setRows] = useState([]),
    [msg, setMsg] = useState('')
  async function load() {
    try {
      const r = await fetch('/api/emails/followup'),
        data = await r.json()
      if (!r.ok) throw Error(data.error)
      setRows(data.drafts)
      setMsg(data.drafts.length ? '' : 'No follow-ups due.')
    } catch (e) {
      setMsg(e.message)
    }
  }
  async function approve(e, row) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    try {
      const r = await fetch('/api/emails/manual', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...values,
            approved: true,
            parentJob: row.id,
            recipientEmail: row.email,
          }),
        }),
        data = await r.json()
      if (!r.ok) throw Error(data.error)
      setRows(rows.filter((r) => r.id !== row.id))
      setMsg(data.message)
    } catch (e) {
      setMsg(e.message)
    }
  }
  return (
    <section className="card">
      <h2 className="section-title">Follow-ups</h2>
      <button className="btn-secondary" onClick={load}>
        Check for follow-ups
      </button>
      <p role="status">{msg}</p>
      {rows.map((row) => (
        <form
          key={row.id}
          className="form-group"
          onSubmit={(e) => approve(e, row)}
        >
          <p>
            {row.business} · {row.email}
          </p>
          <label>
            Authorized purpose
            <select name="purpose" required className="input">
              <option value="">Choose purpose</option>
              <option value="requested_information">
                Requested information
              </option>
              <option value="client_service">Existing client service</option>
            </select>
          </label>
          <label>
            Subject
            <input
              required
              name="subject"
              className="input"
              defaultValue={'Re: ' + row.subject}
            />
          </label>
          <label>
            Message
            <textarea required name="body" className="textarea" />
          </label>
          <button className="btn-secondary">Approve follow-up</button>
        </form>
      ))}
    </section>
  )
}
