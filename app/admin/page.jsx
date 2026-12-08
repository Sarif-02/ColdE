'use client'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

const Icons = {
  Users: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Mail: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Calendar: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  Target: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  TrendUp: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEmailsSent: 0,
    emailsSentToday: 0,
    totalCampaigns: 0,
    activeCampaigns: 0,
    failedEmails: 0,
  })
  const [recentUsers, setRecentUsers] = useState([])
  const [recentEmails, setRecentEmails] = useState([])
  const [loading, setLoading] = useState(true)

  const loadStats = useCallback(async (signal) => {
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]

    const [
      { count: totalUsers },
      { count: totalEmailsSent },
      { count: emailsSentToday },
      { count: totalCampaigns },
      { count: activeCampaigns },
      { count: failedEmails },
    ] = await Promise.all([
      supabase.from('profiles').select('id,full_name,agency_name,role,daily_limit,created_at,sender_email,sender_connected', { count: 'exact', head: true }),
      supabase.from('emails_sent').select('*', { count: 'exact', head: true }),
      supabase.from('emails_sent').select('*', { count: 'exact', head: true }).gte('sent_at', `${today}T00:00:00`),
      supabase.from('campaigns').select('*', { count: 'exact', head: true }),
      supabase.from('campaigns').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('emails_sent').select('*', { count: 'exact', head: true }).eq('status', 'failed'),
    ])
    if (signal?.aborted) return

    setStats({
      totalUsers: totalUsers || 0,
      totalEmailsSent: totalEmailsSent || 0,
      emailsSentToday: emailsSentToday || 0,
      totalCampaigns: totalCampaigns || 0,
      activeCampaigns: activeCampaigns || 0,
      failedEmails: failedEmails || 0,
    })
    setLoading(false)
  }, [])

  const loadRecentData = useCallback(async (signal) => {
    const supabase = createClient()
    const [{ data: users }, { data: emails }] = await Promise.all([
      supabase.from('profiles').select('id,full_name,agency_name,role,daily_limit,created_at,sender_email,sender_connected')
        .order('created_at', { ascending: false }).limit(5),
      supabase.from('emails_sent').select('*, profiles(full_name)')
        .order('sent_at', { ascending: false }).limit(8),
    ])
    if (signal?.aborted) return
    setRecentUsers(users || [])
    setRecentEmails(emails || [])
  }, [])

  useWorkspaceLoad(loadStats)
  useWorkspaceLoad(loadRecentData)

  const statCards = [
    {
      label: 'Total users',
      value: stats.totalUsers,
      icon: Icons.Users,
      color: 'var(--primary)',
      bg: 'var(--icon-bg-primary)',
      href: '/admin/users',
      change: 'All time',
    },
    {
      label: 'Total emails sent',
      value: stats.totalEmailsSent,
      icon: Icons.Mail,
      color: 'var(--success)',
      bg: 'var(--icon-bg-success)',
      href: '/admin/emails',
      change: 'Platform total',
    },
    {
      label: 'Sent today',
      value: stats.emailsSentToday,
      icon: Icons.Calendar,
      color: 'var(--secondary)',
      bg: 'var(--icon-bg-cyan)',
      href: '/admin/emails',
      change: 'All users',
    },
    {
      label: 'Active campaigns',
      value: stats.activeCampaigns,
      icon: Icons.Target,
      color: 'var(--warning)',
      bg: 'var(--icon-bg-warning)',
      href: '/admin/users',
      change: `${stats.totalCampaigns} total`,
    },
    {
      label: 'Failed emails',
      value: stats.failedEmails,
      icon: Icons.AlertTriangle,
      color: 'var(--destructive)',
      bg: 'var(--icon-bg-danger)',
      href: '/admin/emails',
      change: 'Need attention',
    },
  ]

  return (
    <div className="workspace-view">

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Platform overview</h1>
        <p className="page-subtitle">
          Everything happening across all users
        </p>
      </div>

      <div className="admin-metrics">{statCards.map(stat => <Link key={stat.label} href={stat.href}><span>{stat.label}</span><strong>{loading ? '…' : stat.value.toLocaleString()}</strong><small>{stat.change}</small></Link>)}</div>
      {/* Two Column Layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 'var(--space-200)',
      }}
        className="admin-overview-grid"
      >

        {/* Recent Users */}
        <div className="card">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-200)',
          }}>
            <h3 className="section-title">Recent users</h3>
            <Link href="/admin/users" style={{
              fontSize: 'var(--text-sm)',
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-50)',
            }}>
              View all <Icons.ArrowRight />
            </Link>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-75)',
          }}>
            {recentUsers.length === 0 ? (
              <p style={{
                color: 'var(--muted-foreground)',
                fontSize: 'var(--text-sm)',
                textAlign: 'center',
                padding: 'var(--space-200)',
              }}>
                No users yet
              </p>
            ) : recentUsers.map((user) => (
              <div key={user.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-75)',
                padding: 'var(--space-75) var(--space-75)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--background)',
              }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--on-accent)',
                  fontWeight: '700',
                  fontSize: 'var(--text-sm)',
                  flexShrink: 0,
                }}>
                  {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '500',
                    color: 'var(--foreground)',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {user.full_name || 'Unknown'}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                  }}>
                    {user.agency_name || 'No agency'}
                  </p>
                </div>
                <span className={`badge ${
                  user.role === 'admin'
                    ? 'badge-warning'
                    : user.role === 'suspended'
                      ? 'badge-danger'
                      : 'badge-success'
                }`}>
                  {user.role || 'user'}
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
            marginBottom: 'var(--space-200)',
          }}>
            <h3 className="section-title">
              Recent emails
            </h3>
            <Link href="/admin/emails" style={{
              fontSize: 'var(--text-sm)',
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-50)',
            }}>
              View all <Icons.ArrowRight />
            </Link>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-75)',
          }}>
            {recentEmails.length === 0 ? (
              <p style={{
                color: 'var(--muted-foreground)',
                fontSize: 'var(--text-sm)',
                textAlign: 'center',
                padding: 'var(--space-200)',
              }}>
                No emails sent yet
              </p>
            ) : recentEmails.map((email) => (
              <div key={email.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-75)',
                padding: 'var(--space-75) var(--space-75)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--background)',
              }}>
                <span className={`badge ${
                  email.status === 'sent'
                    ? 'badge-success'
                    : 'badge-danger'
                }`}
                  style={{ flexShrink: 0 }}>
                  {email.status === 'sent' ? '✓' : '✕'}
                </span>
                <div style={{
                  flex: 1,
                  overflow: 'hidden',
                }}>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '500',
                    color: 'var(--foreground)',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {email.recipient_email}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                  }}>
                    {email.profiles?.full_name || '—'} •{' '}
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
