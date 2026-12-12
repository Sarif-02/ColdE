'use client'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { evaluateSchedule } from '@/lib/recovery/schedule.mjs'
import Link from 'next/link'

function CampaignProgress({ progress: p }) {
  const scheduler = p.blockers.includes('beta_delivery_disabled') ? 'Off for beta accounts'
    : !p.allowed ? 'Off pending country approval'
    : p.blockers.some(b=>b.startsWith('scheduler_')) ? 'Worker heartbeat unconfirmed'
    : p.processing ? 'Processing approved jobs' : p.queued ? 'Waiting for schedule checks' : 'No pending jobs'
  return <dl className="beta-progress">
    <div><dt>Discovery</dt><dd>{p.matching ?? '—'} matches · {p.saved} saved · {p.reviewed} websites reviewed</dd></div>
    <div><dt>Contact review</dt><dd>{p.candidates} candidate mailboxes · {p.contacts} contacts · {p.eligible} eligible</dd></div>
    <div><dt>Approval</dt><dd>{p.drafts} drafts awaiting approval · {p.approved} approved · {p.queued} queued</dd></div>
    <div><dt>Scheduled processing</dt><dd>{scheduler} · {p.processing} in progress · {p.accepted} accepted · {p.replies} replies</dd>
      {(p.failed+p.uncertain+p.blocked)>0 && <dd>{p.failed} failed · {p.uncertain} uncertain · {p.blocked} blocked</dd>}</div>
  </dl>
}

export default function CampaignsPage() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState([])
  const [pipeline, setPipeline] = useState({})
  const [limits, setLimits] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const loadCampaigns = useCallback(
    async (signal) => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('campaigns')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      try {
        const response = await fetch('/api/finder/businesses?campaigns=1', { signal })
        if (!response.ok) throw Error()
        const result = await response.json()
        const healthResponse = await fetch('/api/health', { signal })
        const health = healthResponse.ok ? await healthResponse.json() : null
        if (signal?.aborted) return
        setLimits({
          daily: result.dailyLimit,
          monthly: health?.monthlyLimit,
          used: health?.usage,
        })
        setPipeline(
          Object.fromEntries(
            result.campaigns.map((c) => [
              c.id,
              {
                ...c.counts,
                matching:c.discovery?.frequency && c.discovery.frequency!=='off' ? c.discovery.matched : c.counts.matching,
                discovery:c.discovery,
                allowed: c.allowed,
                blockers:
                  health?.campaigns?.find((item) => item.id === c.id)?.blockers || [],
                missing: health?.missing || [],
              },
            ]),
          ),
        )
      } catch {
        if (!signal?.aborted) setError('Campaign progress is unavailable.')
      }
      if (signal?.aborted) return
      if (error) setError('Could not load campaigns. Refresh to try again.')
      setCampaigns(data || [])
      setLoading(false)
    },
    [user],
  )

  useWorkspaceLoad(loadCampaigns, Boolean(user))

  async function toggleCampaign(campaign) {
    setActionLoading(campaign.id)
    const supabase = createClient()
    const { error } = await supabase
      .from('campaigns')
      .update({
        status: campaign.status === 'active' ? 'paused' : 'active',
      })
      .eq('id', campaign.id)
      .eq('user_id', user.id)
    if (error) setError('Could not update this campaign. Try again.')
    setActionLoading(null)
    loadCampaigns()
  }

  async function deleteCampaign(id) {
    setActionLoading(id)
    const supabase = createClient()
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
    if (error) setError('Could not update this campaign. Try again.')
    setActionLoading(null)
    setDeleteConfirm(null)
    loadCampaigns()
  }

  function state(c) {
    if (c.status !== 'active') return c.status
    const p = pipeline[c.id]
    if (!p) return 'Progress unavailable'
    if (p.processing) return 'Processing approved jobs'
    if (p.queued) {
      if (!p.allowed) return 'Paused · delivery disabled'
      const schedule = evaluateSchedule(c).reason
      if (schedule === 'after_end') return 'Completed · schedule ended'
      if (['weekday_disabled', 'before_start', 'outside_window'].includes(schedule))
        return 'Scheduled · outside window'
      if (
        schedule !== 'eligible' ||
        p.missing.length ||
        p.blockers.some((code) =>
          ['sender_disconnected','scheduler_execution_unconfirmed','scheduler_heartbeat_overdue', 'subscription_required', 'monthly_limit'].includes(code),
        )
      )
        return 'Blocked · configuration required'
      return 'Ready · approved jobs available'
    }
    if (p.blocked || p.uncertain || p.failed) return 'Blocked · review message log'
    if (p.accepted && p.approved === p.accepted && !p.drafts)
      return 'Approved queue completed'
    if (p.discovery?.state==='waiting_for_region') return 'Waiting for regional data'
    if (['pending','queued','processing'].includes(p.discovery?.state)) return 'Discovery in progress'
    if (p.discovery?.state==='failed') return 'Discovery failed'
    if (p.discovery?.state==='completed' && p.discovery.matched===0 && !p.saved) return 'No matching opportunities'
    if (!p.saved) return 'Active · awaiting discovery'
    if (!p.reviewed) return 'Active · awaiting website review'
    if (!p.contacts && !p.candidates) return 'Active · no contacts available'
    if (!p.eligible) return 'Active · awaiting contact eligibility'
    return p.drafts ? 'Active · awaiting draft approval' : 'Active · awaiting first draft'
  }

  const activeCampaigns = campaigns.filter((c) => c.status === 'active')

  return (
    <div className="work-page">
      <header className="work-heading">
        <div>
          <h1 className="page-title">Campaigns</h1>
          <p className="page-subtitle">
            {loading
              ? 'Loading campaigns…'
              : activeCampaigns.length + ' active · ' + campaigns.length + ' total'}
          </p>
        </div>
        <Link className="btn-primary" href="/dashboard/campaigns/new">
          New campaign
        </Link>
      </header>
      {limits?.monthly===0 && <p>Beta access · Discovery and drafts only. Delivery is disabled.</p>}
      {limits?.monthly!==0 && Boolean(limits?.daily) && (
        <p>
          Shared account limit · {limits.daily} per UTC day
          {limits.monthly && limits.used != null && (
            <>
              {' '}
              · {limits.used} of {limits.monthly} used this month
            </>
          )}
        </p>
      )}
      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      {loading ? (
        <div className="skeleton" role="status" aria-label="Loading campaigns" />
      ) : campaigns.length === 0 ? (
        !error && (
          <section className="card welcome-note">
            <h2 className="heading-5">Choose your first market</h2>
            <p>
              Pick a business niche and town. The campaign wizard will walk you through your
              pitch, portfolio and sending schedule.
            </p>
            <Link href="/dashboard/campaigns/new">Create first campaign</Link>
          </section>
        )
      ) : (
        campaigns.map((c) => (
          <article key={c.id} className="card work-page">
            <header className="work-heading">
              <div>
                <h2 className="heading-5">{c.name || [c.niche, c.country].join(' · ')}</h2>
                <p>{[c.niche, c.city, c.country].filter(Boolean).join(' · ')}</p>
              </div>
              <span className="badge badge-gray">{state(c)}</span>
            </header>
            <p>
              {c.email_type === 'ai' ? 'AI email' : 'Manual template'} · {c.send_time_start}{' '}
              – {c.send_time_end}
              {c.duration_end &&
                ' · Until ' + new Date(c.duration_end).toLocaleDateString()}
            </p>
            {pipeline[c.id] && <CampaignProgress progress={pipeline[c.id]} />}
            {pipeline[c.id]?.blockers.length > 0 && (
              <p>
                {pipeline[c.id].blockers
                  .map((reason) => reason.replaceAll('_', ' '))
                  .join(' · ')}
              </p>
            )}
            {!c.city && !pipeline[c.id]?.discovery && <p>Select a city in discovery to see matching businesses.</p>}
            {pipeline[c.id]?.discovery && <p>Discovery · {pipeline[c.id].discovery.city} · {pipeline[c.id].discovery.frequency} · {pipeline[c.id].discovery.state.replaceAll('_',' ')} {pipeline[c.id].discovery.last_error}</p>}
            {limits?.monthly!==0 && pipeline[c.id]?.blockers.includes('sender_disconnected') && <Link href="/dashboard/settings">Connect sender</Link>}
            {pipeline[c.id]?.eligible > 0 && (
              <Link href={'/dashboard/emails?campaign=' + c.id}>Open campaign writer</Link>
            )}
            {(pipeline[c.id]?.failed > 0 ||
              pipeline[c.id]?.uncertain > 0 ||
              pipeline[c.id]?.blocked > 0) && (
              <Link href="/dashboard/log">Review message log</Link>
            )}
            <Link href={'/dashboard/discovery?campaign=' + c.id}>
              Find campaign opportunities
            </Link>
            <label>
              Campaign limit · sent today · {c.emails_sent_today || 0} / {c.daily_limit}
              <progress value={c.emails_sent_today || 0} max={c.daily_limit || 1} />
            </label>
            <div className="work-actions">
              <button
                className="btn-secondary"
                disabled={actionLoading === c.id}
                onClick={() => toggleCampaign(c)}
              >
                {c.status === 'active' ? 'Pause' : 'Resume'}
              </button>
              {deleteConfirm === c.id ? (
                <>
                  <button
                    className="btn-danger"
                    disabled={actionLoading === c.id}
                    onClick={() => deleteCampaign(c.id)}
                  >
                    Confirm deletion
                  </button>
                  <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button className="btn-secondary" onClick={() => setDeleteConfirm(c.id)}>
                  Delete campaign
                </button>
              )}
            </div>
          </article>
        ))
      )}
    </div>
  )
}
