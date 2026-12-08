'use client'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function CampaignsPage() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const loadCampaigns = useCallback(async (signal) => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (signal?.aborted) return
    if (error) setError('Could not load campaigns. Refresh to try again.')
    setCampaigns(data || [])
    setLoading(false)
  }, [user])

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
    const { error } = await supabase.from('campaigns').delete().eq('id', id).eq('user_id', user.id)
    if (error) setError('Could not update this campaign. Try again.')
    setActionLoading(null)
    setDeleteConfirm(null)
    loadCampaigns()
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
              Pick a business niche and town. The campaign wizard will walk you through your pitch,
              portfolio and sending schedule.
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
              <span className="badge badge-gray">{c.status}</span>
            </header>
            <p>
              {c.email_type === 'ai' ? 'AI email' : 'Manual template'} · {c.send_time_start} –{' '}
              {c.send_time_end}
              {c.duration_end && ' · Until ' + new Date(c.duration_end).toLocaleDateString()}
            </p>
            <label>
              Sent today · {c.emails_sent_today || 0} / {c.daily_limit}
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
