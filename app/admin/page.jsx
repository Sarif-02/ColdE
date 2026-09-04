'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function AdminOverviewPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeToday: 0,
    totalEmailsSent: 0,
    emailsSentToday: 0,
    totalCampaigns: 0,
    activeCampaigns: 0,
    failedEmails: 0,
  })
  const [recentUsers, setRecentUsers] = useState([])
  const [recentEmails, setRecentEmails] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
    loadRecentData()
  }, [])

  async function loadStats() {
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]

    // Total users
    const { count: totalUsers } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })

    // Total emails
    const { count: totalEmailsSent } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })

    // Emails today
    const { count: emailsSentToday } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .gte('sent_at', `${today}T00:00:00`)

    // Failed emails
    const { count: failedEmails } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'failed')

    // Total campaigns
    const { count: totalCampaigns } = await supabase
      .from('campaigns')
      .select('*', { count: 'exact', head: true })

    // Active campaigns
    const { count: activeCampaigns } = await supabase
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active')

    setStats({
      totalUsers: totalUsers || 0,
      totalEmailsSent: totalEmailsSent || 0,
      emailsSentToday: emailsSentToday || 0,
      failedEmails: failedEmails || 0,
      totalCampaigns: totalCampaigns || 0,
      activeCampaigns: activeCampaigns || 0,
    })

    setLoading(false)
  }

  async function loadRecentData() {
    const supabase = createClient()

    // Recent users
    const { data: users } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5)

    setRecentUsers(users || [])

    // Recent emails across all users
    const { data: emails } = await supabase
      .from('emails_sent')
      .select('*')
      .order('sent_at', { ascending: false })
      .limit(10)

    setRecentEmails(emails || [])
  }

  const statCards = [
    {
      label: 'Total Users',
      value: stats.totalUsers,
      icon: '👥',
      color: '#6c47ff',
      href: '/admin/users',
    },
    {
      label: 'Total Emails Sent',
      value: stats.totalEmailsSent,
      icon: '📧',
      color: '#22c55e',
      href: '/admin/emails',
    },
    {
      label: 'Emails Today',
      value: stats.emailsSentToday,
      icon: '📅',
      color: '#06b6d4',
      href: '/admin/emails',
    },
    {
      label: 'Active Campaigns',
      value: stats.activeCampaigns,
      icon: '🎯',
      color: '#f59e0b',
      href: '/admin/users',
    },
    {
      label: 'Total Campaigns',
      value: stats.totalCampaigns,
      icon: '📋',
      color: '#8b5cf6',
      href: '/admin/users',
    },
    {
      label: 'Failed Emails',
      value: stats.failedEmails,
      icon: '❌',
      color: '#ef4444',
      href: '/admin/emails',
    },
  ]

  return (
    <div className="animate-fade-in">

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Platform Overview</h1>
        <p className="page-subtitle">
          Everything happening across all users
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px',
        marginBottom: '32px',
      }}>
        {statCards.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            style={{ textDecoration: 'none' }}
          >
            <div className="stat-card" style={{
              cursor: 'pointer',
              transition: 'transform 0.15s ease',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <span className="stat-label">{stat.label}</span>
                <span style={{ fontSize: '20px' }}>{stat.icon}</span>
              </div>
              <div className="stat-value" style={{
                color: stat.color,
              }}>
                {loading ? '—' : stat.value.toLocaleString()}
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '24px',
      }}
        className="admin-overview-grid"
      >

        {/* Recent Users */}
        <div className="card">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}>
            <h3 style={{
              fontSize: '15px',
              fontWeight: '700',
              color: 'var(--foreground)',
              margin: 0,
            }}>
              Recent Users
            </h3>
            <Link href="/admin/users" style={{
              fontSize: '13px',
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '600',
            }}>
              View All →
            </Link>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}>
            {recentUsers.length === 0 ? (
              <p style={{
                color: 'var(--muted-foreground)',
                fontSize: '14px',
                textAlign: 'center',
                padding: '20px',
              }}>
                No users yet
              </p>
            ) : recentUsers.map((user) => (
              <div key={user.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background:
                    'linear-gradient(135deg, #6c47ff, #a78bfa)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: '700',
                  fontSize: '12px',
                  flexShrink: 0,
                }}>
                  {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <p style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {user.full_name || 'Unknown'}
                  </p>
                  <p style={{
                    fontSize: '11px',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                  }}>
                    {user.agency_name || 'No agency'}
                  </p>
                </div>
                <span className={`badge ${
                  user.role === 'admin'
                    ? 'badge-purple'
                    : 'badge-success'
                }`}>
                  {user.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Emails */}
        <div className="card">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
          }}>
            <h3 style={{
              fontSize: '15px',
              fontWeight: '700',
              color: 'var(--foreground)',
              margin: 0,
            }}>
              Recent Emails (All Users)
            </h3>
            <Link href="/admin/emails" style={{
              fontSize: '13px',
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '600',
            }}>
              View All →
            </Link>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}>
            {recentEmails.length === 0 ? (
              <p style={{
                color: 'var(--muted-foreground)',
                fontSize: '14px',
                textAlign: 'center',
                padding: '20px',
              }}>
                No emails sent yet
              </p>
            ) : recentEmails.map((email) => (
              <div key={email.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '8px 0',
                borderBottom: '1px solid var(--border)',
              }}>
                <span className={`badge ${
                  email.status === 'sent'
                    ? 'badge-success'
                    : 'badge-danger'
                }`}
                  style={{ flexShrink: 0 }}>
                  {email.status === 'sent' ? '✅' : '❌'}
                </span>
                <div style={{
                  flex: 1,
                  overflow: 'hidden',
                }}>
                  <p style={{
                    fontSize: '12px',
                    color: 'var(--foreground)',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {email.recipient_email}
                  </p>
                  <p style={{
                    fontSize: '11px',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                  }}>
                    {email.niche || '—'} •{' '}
                    {new Date(email.sent_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .admin-overview-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}