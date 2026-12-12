'use client'
import { useState } from 'react'
import { countries, reviewedMarkets } from '@/lib/recovery/markets.mjs'

const time = (value) =>
  value ? new Date(value).toLocaleString() : 'unconfirmed'
const statuses = (counts) =>
  counts
    ? Object.entries(counts)
        .map(([k, n]) => k.replaceAll('_', ' ') + ' ' + n)
        .join(', ') || 'none'
    : 'unavailable'

export default function CampaignHealth() {
  const [recipientCountry, setRecipientCountry] = useState('')
  const [health, setHealth] = useState(null),
    [msg, setMsg] = useState('')
  async function load(dry) {
    setMsg('Checking…')
    setHealth(null)
    try {
      const res = await fetch('/api/health' + (dry ? '?dry_run=1' : ''))
      const data = await res.json()
      if (!res.ok) throw Error(data.error)
      setHealth(data)
      setMsg('')
    } catch (error) {
      setMsg(error.message)
    }
  }
  const d = health?.diagnostics
  return (
    <section className="card">
      <header className="work-heading">
        <h2 className="section-title">Campaign health</h2>
        <button className="btn-secondary" onClick={() => load(false)}>
          Check health
        </button>
        <button className="btn-secondary" onClick={() => load(true)}>
          Test schedule without sending
        </button>
      </header>
      {msg && <p role="status">{msg}</p>}
      {health && (
        <>
          <p>
            Database ·{' '}
            {health.problems.length
              ? 'Some reads failed'
              : 'Recovery queries succeeded'}
          </p>
          {health.problems.length > 0 && (
            <p className="alert alert-warning">
              {[...new Set(health.problems.map((p) => p.message))].join(' ')}{' '}
              Affected reads ·{' '}
              {health.problems.map((p) => p.section).join(', ')}.
            </p>
          )}
          <p>
            Scheduler last completed {time(d?.workers.scheduler)} · Task worker
            last completed {time(d?.workers.tasks)} · Next execution unconfirmed
          </p>
          <p>
            Last workspace run {time(health.lastRun)} · Last accepted message{' '}
            {time(d?.last_sent)} · Last mailbox check{' '}
            {time(health.lastReplyCheck)}
          </p>
          <p>
            Saved businesses {d?.businesses ?? 'unknown'} · Reviewed without an
            independent website {d?.reviewed_no_website ?? 'unknown'} · Latest
            discovery {health.lastDiscovery?.status || 'unconfirmed'}{' '}
            {health.lastDiscovery?.reason}
          </p>
          <p>
            Contacts {d?.contacts ?? 'unknown'} · Eligible{' '}
            {d?.eligible ?? 'unknown'} · Suppressions{' '}
            {d?.suppressed ?? 'unknown'} · Sources include manual entry and CSV.
            See Discovery for available mailbox checks. A provider result never grants permission.
          </p>
          <label className="form-group">
            Check recipient country before a scheduled test
            <select className="input" value={recipientCountry} onChange={e=>setRecipientCountry(e.target.value)}>
              <option value="">Select a country</option>
              {Object.entries(countries).map(([code,name])=><option key={code} value={code}>{name}</option>)}
            </select>
          </label>
          {recipientCountry && <p role="status">{!reviewedMarkets.includes(recipientCountry)
            ? 'Discovery only. Campaign delivery and live scheduled tests are blocked for this country.'
            : !health.deliveryCountries?.includes(recipientCountry)
            ? 'Country approval is missing on this deployment.'
            : 'Country enabled. A permitted purpose, permission, authorized sender, quota and message approval are still required.'}
            {' '}This check never creates a job or sends a message.</p>}
          {health.pipeline && (
            <p>
              Businesses needing website review {health.pipeline.website_review} ·
              Drafts awaiting approval {health.pipeline.drafts_awaiting_approval} ·
              Approved messages {health.pipeline.approved} · Queued {health.jobs ? health.jobs.pending ?? 0 : 'unknown'} ·
              Blocked {health.jobs ? health.jobs.blocked ?? 0 : 'unknown'} · Accepted {health.pipeline.accepted} · Replies {health.pipeline.replies}
            </p>
          )}
          <p>
            Sender{' '}
            {health.sender ||
              (health.problems.some((p) => p.section === 'Sender')
                ? 'unknown'
                : 'disconnected')}{' '}
            · Monthly reservations {health.usage ?? 'unknown'} /{' '}
            {health.monthlyLimit ?? 'unknown'} · {health.plan}{' '}
            {health.pipeline?.owner_test ? 'owner test access' : health.subscriptionStatus}{' '}
            {health.expires && 'through ' + time(health.expires)}
          </p>
          <p>
            Message jobs · {statuses(health.jobs)} · Recorded reasons ·{' '}
            {statuses(d?.reasons)}
          </p>
          <p>
            Draft previews await approval in the editor. Approving a preview
            creates a message job.
          </p>
          <p>
            {Object.entries(health.providers)
              .map(
                ([k, on]) => k + ' ' + (on ? 'configured' : 'not configured'),
              )
              .join(' · ')}
          </p>
          {health.missing.length > 0 && (
            <p className="alert alert-warning">
              Configure {health.missing.join(', ')}.
            </p>
          )}
          {health.campaigns.map((c) => (
            <p key={c.id}>
              <strong>{c.name}</strong> · {c.timezone} · Schedule{' '}
              {c.now.replaceAll('_', ' ')} · Next eligible tick {time(c.next)} ·
              Daily cap {c.dailyLimit} · Last worker decision{' '}
              {c.last || 'unrecorded'} · Jobs{' '}
              {statuses(d ? c.queue || {} : null)} ·{' '}
              {c.blockers.map((x) => x.replaceAll('_', ' ')).join(' · ')}{' '}
              {c.decision && ' · Dry run ' + c.decision.replaceAll('_', ' ')}
            </p>
          ))}
          {health.tasks?.length > 0 && (
            <details>
              <summary>Recent background tasks</summary>
              {health.tasks.map((t) => (
                <p key={t.id}>
                  {t.kind.replaceAll('_', ' ')} · {t.status} {t.reason}
                </p>
              ))}
            </details>
          )}
        </>
      )}
    </section>
  )
}
