'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

const Icons = {
  Plus: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Play: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  ),
  Pause: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  ),
  Trash: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  ),
  Target: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  Mail: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Clock: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  Bot: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v4" />
    </svg>
  ),
  Edit: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  MapPin: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
}

function StatusBadge({ status }) {
  const styles = {
    active: { class: 'badge-success', label: 'Active', dot: '#10B981' },
    paused: { class: 'badge-warning', label: 'Paused', dot: '#F59E0B' },
    completed: { class: 'badge-purple', label: 'Completed', dot: '#6366F1' },
  }
  const s = styles[status] || styles.paused
  return (
    <span className={`badge ${s.class}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
      <span style={{
        width: '6px', height: '6px',
        borderRadius: '50%',
        background: s.dot,
        flexShrink: 0,
      }} />
      {s.label}
    </span>
  )
}

export default function CampaignsPage() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    if (user) loadCampaigns()
  }, [user])

  async function loadCampaigns() {
    const supabase = createClient()
    const { data } = await supabase
      .from('campaigns')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    setCampaigns(data || [])
    setLoading(false)
  }

  async function toggleCampaign(campaign) {
    setActionLoading(campaign.id)
    const supabase = createClient()
    await supabase
      .from('campaigns')
      .update({
        status: campaign.status === 'active' ? 'paused' : 'active',
      })
      .eq('id', campaign.id)
      .eq('user_id', user.id)
    setActionLoading(null)
    loadCampaigns()
  }

  async function deleteCampaign(id) {
    setActionLoading(id)
    const supabase = createClient()
    await supabase
      .from('campaigns')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)
    setActionLoading(null)
    setDeleteConfirm(null)
    loadCampaigns()
  }

  const activeCampaigns = campaigns.filter(
    (c) => c.status === 'active'
  )
  const pausedCampaigns = campaigns.filter(
    (c) => c.status === 'paused'
  )

  return (
    <div className="animate-fade-in">

      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '12px',
      }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Campaigns</h1>
          <p className="page-subtitle">
            {activeCampaigns.length} active •{' '}
            {campaigns.length} total
          </p>
        </div>
        <Link
          href="/dashboard/campaigns/new"
          className="btn-primary"
        >
          <Icons.Plus />
          New campaign
        </Link>
      </div>

      {/* Loading */}
      {loading ? (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          padding: '60px',
        }}>
          <div className="spinner"
            style={{ width: '32px', height: '32px' }} />
        </div>
      ) : campaigns.length === 0 ? (

        // Empty State
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <Icons.Target />
            </div>
            <p className="empty-title">No campaigns yet</p>
            <p className="empty-desc">
              Create your first campaign to start finding
              businesses and sending personalized emails automatically
            </p>
            <Link
              href="/dashboard/campaigns/new"
              className="btn-primary"
              style={{ marginTop: '4px' }}
            >
              <Icons.Plus />
              Create first campaign
            </Link>
          </div>
        </div>
      ) : (

        // Campaigns List
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          {campaigns.map((campaign) => {
            const progress = Math.min(
              ((campaign.emails_sent_today || 0) /
                campaign.daily_limit) * 100,
              100
            )

            return (
              <div
                key={campaign.id}
                className="card"
                style={{
                  transition: 'border-color 0.15s ease',
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}>

                  {/* Left Info */}
                  <div style={{ flex: 1, minWidth: '200px' }}>

                    {/* Title Row */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      marginBottom: '10px',
                      flexWrap: 'wrap',
                    }}>
                      <h3 style={{
                        fontSize: '15px',
                        fontWeight: '600',
                        color: 'var(--foreground)',
                        margin: 0,
                      }}>
                        {campaign.name ||
                          `${campaign.niche} — ${campaign.country}`}
                      </h3>
                      <StatusBadge status={campaign.status} />
                      <span className={`badge ${
                        campaign.email_type === 'ai'
                          ? 'badge-cyan'
                          : 'badge-gray'
                      }`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}>
                        {campaign.email_type === 'ai'
                          ? <><Icons.Bot /> AI</>
                          : <><Icons.Edit /> Template</>}
                      </span>
                    </div>

                    {/* Meta Row */}
                    <div style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '16px',
                      fontSize: '12px',
                      color: 'var(--muted-foreground)',
                      marginBottom: '14px',
                    }}>
                      <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}>
                        <Icons.MapPin />
                        {campaign.city
                          ? `${campaign.city}, `
                          : ''}{campaign.country}
                      </span>
                      <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}>
                        <Icons.Target />
                        {campaign.niche}
                      </span>
                      <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}>
                        <Icons.Mail />
                        {campaign.daily_limit} emails/day
                      </span>
                      <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}>
                        <Icons.Clock />
                        {campaign.send_time_start} —{' '}
                        {campaign.send_time_end}
                      </span>
                      {campaign.duration_end && (
                        <span>
                          Until{' '}
                          {new Date(campaign.duration_end)
                            .toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {/* Progress */}
                    <div>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '6px',
                      }}>
                        <span style={{
                          fontSize: '12px',
                          color: 'var(--muted-foreground)',
                        }}>
                          Today's progress
                        </span>
                        <span style={{
                          fontSize: '12px',
                          fontWeight: '600',
                          color: 'var(--foreground)',
                        }}>
                          {campaign.emails_sent_today || 0}
                          /{campaign.daily_limit}
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    alignItems: 'flex-start',
                    flexShrink: 0,
                  }}>
                    {/* Pause / Resume */}
                    <button
                      onClick={() => toggleCampaign(campaign)}
                      disabled={actionLoading === campaign.id}
                      className="btn-secondary"
                      style={{ fontSize: '13px' }}
                    >
                      {actionLoading === campaign.id ? (
                        <div className="spinner"
                          style={{ width: '14px', height: '14px' }} />
                      ) : campaign.status === 'active' ? (
                        <><Icons.Pause /> Pause</>
                      ) : (
                        <><Icons.Play /> Resume</>
                      )}
                    </button>

                    {/* Delete */}
                    {deleteConfirm === campaign.id ? (
                      <div style={{
                        display: 'flex',
                        gap: '6px',
                      }}>
                        <button
                          onClick={() => deleteCampaign(campaign.id)}
                          className="btn-danger"
                          style={{ fontSize: '12px' }}
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(null)}
                          className="btn-secondary"
                          style={{ fontSize: '12px' }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeleteConfirm(campaign.id)}
                        className="btn-icon"
                        title="Delete campaign"
                      >
                        <Icons.Trash />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}