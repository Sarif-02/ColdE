'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function CampaignsPage() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)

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

  // Pause or resume campaign
  async function toggleCampaign(campaign) {
    setActionLoading(campaign.id)
    const supabase = createClient()
    const newStatus = campaign.status === 'active'
      ? 'paused'
      : 'active'

    await supabase
      .from('campaigns')
      .update({ status: newStatus })
      .eq('id', campaign.id)
      .eq('user_id', user.id)

    setActionLoading(null)
    loadCampaigns()
  }

  // Delete campaign
  async function deleteCampaign(id) {
    setActionLoading(id)
    const supabase = createClient()
    await supabase
      .from('campaigns')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    setActionLoading(null)
    loadCampaigns()
  }

  // Get status badge style
  function getStatusBadge(status) {
    switch (status) {
      case 'active':
        return { class: 'badge-success', label: '🟢 Active' }
      case 'paused':
        return { class: 'badge-warning', label: '⏸️ Paused' }
      case 'completed':
        return { class: 'badge-purple', label: '✅ Completed' }
      default:
        return { class: 'badge-purple', label: status }
    }
  }

  return (
    <div className="animate-fade-in">

      {/* Page Header */}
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
            Manage your automated email outreach campaigns
          </p>
        </div>
        <Link href="/dashboard/campaigns/new" className="btn-primary">
          + New Campaign
        </Link>
      </div>

      {/* Loading State */}
      {loading ? (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px',
        }}>
          <div className="spinner"
            style={{ width: '32px', height: '32px' }} />
        </div>
      ) : campaigns.length === 0 ? (

        // Empty State
        <div className="card" style={{
          textAlign: 'center',
          padding: '48px',
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎯</div>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '700',
            color: 'var(--foreground)',
            marginBottom: '8px',
          }}>
            No campaigns yet
          </h3>
          <p style={{
            color: 'var(--muted-foreground)',
            fontSize: '14px',
            marginBottom: '24px',
            maxWidth: '400px',
            margin: '0 auto 24px',
            lineHeight: '1.6',
          }}>
            Create your first campaign to start finding
            businesses and sending personalized emails automatically
          </p>
          <Link
            href="/dashboard/campaigns/new"
            className="btn-primary"
          >
            + Create First Campaign
          </Link>
        </div>
      ) : (

        // Campaigns List
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}>
          {campaigns.map((campaign) => {
            const badge = getStatusBadge(campaign.status)
            return (
              <div key={campaign.id} className="card">
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}>

                  {/* Left — Campaign Info */}
                  <div style={{ flex: 1 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      marginBottom: '8px',
                      flexWrap: 'wrap',
                    }}>
                      <h3 style={{
                        fontSize: '16px',
                        fontWeight: '700',
                        color: 'var(--foreground)',
                        margin: 0,
                      }}>
                        {campaign.name || `${campaign.niche} — ${campaign.country}`}
                      </h3>
                      <span className={`badge ${badge.class}`}>
                        {badge.label}
                      </span>
                      <span className="badge badge-purple">
                        {campaign.email_type === 'ai'
                          ? '🤖 AI Email'
                          : '✍️ Manual Template'}
                      </span>
                    </div>

                    {/* Campaign Details */}
                    <div style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '16px',
                      fontSize: '13px',
                      color: 'var(--muted-foreground)',
                    }}>
                      <span>📍 {campaign.city
                        ? `${campaign.city}, `
                        : ''}{campaign.country}
                      </span>
                      <span>🏪 {campaign.niche}</span>
                      <span>📧 {campaign.daily_limit} emails/day</span>
                      <span>⏰ {campaign.send_time_start}
                        — {campaign.send_time_end}
                      </span>
                      {campaign.duration_end && (
                        <span>📅 Until{' '}
                          {new Date(campaign.duration_end)
                            .toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginTop: '12px' }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                        color: 'var(--muted-foreground)',
                        marginBottom: '4px',
                      }}>
                        <span>Today's Progress</span>
                        <span>
                          {campaign.emails_sent_today || 0}
                          /{campaign.daily_limit} sent
                        </span>
                      </div>
                      <div style={{
                        height: '6px',
                        backgroundColor: 'var(--muted)',
                        borderRadius: '999px',
                        overflow: 'hidden',
                      }}>
                        <div style={{
                          height: '100%',
                          width: `${Math.min(
                            ((campaign.emails_sent_today || 0)
                              / campaign.daily_limit) * 100,
                            100
                          )}%`,
                          backgroundColor: 'var(--primary)',
                          borderRadius: '999px',
                          transition: 'width 0.3s ease',
                        }} />
                      </div>
                    </div>
                  </div>

                  {/* Right — Actions */}
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                    alignItems: 'flex-start',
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
                        '⏸️ Pause'
                      ) : (
                        '▶️ Resume'
                      )}
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => deleteCampaign(campaign.id)}
                      disabled={actionLoading === campaign.id}
                      className="btn-danger"
                      style={{ fontSize: '13px' }}
                    >
                      🗑️ Delete
                    </button>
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