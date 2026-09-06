'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

const Icons = {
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
  MessageCircle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Plus: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Send: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Link: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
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

function getGreeting(name) {
  const hour = new Date().getHours()
  const firstName = name?.split(' ')[0] || 'there'
  if (hour < 12) return `Good morning, ${firstName} 👋`
  if (hour < 17) return `Good afternoon, ${firstName} 👋`
  return `Good evening, ${firstName} 👋`
}

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState({
    totalSent: 0,
    sentToday: 0,
    activeCampaigns: 0,
    totalReplies: 0,
  })
  const [recentEmails, setRecentEmails] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadStats()
      loadRecentEmails()
    }
  }, [user])

  async function loadStats() {
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]

    const [
      { count: totalSent },
      { count: sentToday },
      { count: activeCampaigns },
      { count: totalReplies },
    ] = await Promise.all([
      supabase.from('emails_sent').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('emails_sent').select('*', { count: 'exact', head: true }).eq('user_id', user.id).gte('sent_at', `${today}T00:00:00`),
      supabase.from('campaigns').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'active'),
      supabase.from('emails_sent').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('replied', true),
    ])

    setStats({
      totalSent: totalSent || 0,
      sentToday: sentToday || 0,
      activeCampaigns: activeCampaigns || 0,
      totalReplies: totalReplies || 0,
    })
    setLoading(false)
  }

  async function loadRecentEmails() {
    const supabase = createClient()
    const { data } = await supabase
      .from('emails_sent')
      .select('*')
      .eq('user_id', user.id)
      .order('sent_at', { ascending: false })
      .limit(5)
    setRecentEmails(data || [])
  }

  const statCards = [
    {
      label: 'Total Sent',
      value: stats.totalSent,
      icon: Icons.Mail,
      iconBg: 'var(--icon-bg-primary)',
      iconColor: 'var(--primary)',
      change: 'All time',
      changeType: 'neutral',
    },
    {
      label: 'Sent Today',
      value: stats.sentToday,
      icon: Icons.Calendar,
      iconBg: 'var(--icon-bg-success)',
      iconColor: 'var(--success)',
      change: 'Today',
      changeType: 'neutral',
    },
    {
      label: 'Active Campaigns',
      value: stats.activeCampaigns,
      icon: Icons.Target,
      iconBg: 'var(--icon-bg-warning)',
      iconColor: 'var(--warning)',
      change: 'Running now',
      changeType: 'neutral',
    },
    {
      label: 'Replies',
      value: stats.totalReplies,
      icon: Icons.MessageCircle,
      iconBg: 'var(--icon-bg-cyan)',
      iconColor: 'var(--secondary)',
      change: stats.totalSent > 0
        ? `${((stats.totalReplies / stats.totalSent) * 100).toFixed(1)}% rate`
        : '0% rate',
      changeType: stats.totalReplies > 0 ? 'up' : 'neutral',
    },
  ]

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
        <div>
          <h1 className="page-title">
            {getGreeting(profile?.full_name)}
          </h1>
          <p className="page-subtitle">
            Here's what's happening with your outreach
          </p>
        </div>
        <Link
          href="/dashboard/campaigns/new"
          className="btn-primary"
        >
          <Icons.Plus />
          New Campaign
        </Link>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '14px',
        marginBottom: '24px',
      }}>
        {statCards.map((stat) => (
          <div key={stat.label} className="stat-card">
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}>
              <p className="stat-label">{stat.label}</p>
              <div
                className="stat-icon"
                style={{
                  background: stat.iconBg,
                  color: stat.iconColor,
                }}
              >
                <stat.icon />
              </div>
            </div>
            <p className="stat-value">
              {loading ? (
                <span className="animate-pulse"
                  style={{ color: 'var(--muted-foreground)' }}>
                  —
                </span>
              ) : stat.value.toLocaleString()}
            </p>
            <p className={`stat-change ${stat.changeType}`}
              style={{ marginTop: '6px' }}>
              {stat.changeType === 'up' && <Icons.TrendUp />}{' '}
              {stat.change}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Actions + Recent Emails */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '300px 1fr',
        gap: '16px',
        alignItems: 'start',
      }}
        className="dashboard-grid"
      >

        {/* Quick Actions */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}>
          <p className="section-title" style={{ marginBottom: '4px' }}>
            Quick actions
          </p>

          {[
            {
              icon: Icons.Plus,
              iconBg: 'var(--icon-bg-primary)',
              iconColor: 'var(--primary)',
              title: 'New campaign',
              desc: 'Set up automated outreach',
              href: '/dashboard/campaigns/new',
            },
            {
              icon: Icons.Send,
              iconBg: 'var(--icon-bg-cyan)',
              iconColor: 'var(--secondary)',
              title: 'Send email',
              desc: 'Manual or bulk send',
              href: '/dashboard/emails',
            },
            {
              icon: Icons.Link,
              iconBg: 'var(--icon-bg-purple)',
              iconColor: 'var(--tertiary)',
              title: 'Add portfolio link',
              desc: 'AI reads your work',
              href: '/dashboard/portfolio',
            },
          ].map((action) => (
            <Link
              key={action.title}
              href={action.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '14px',
                borderRadius: '10px',
                background: 'var(--card)',
                border: '1px solid var(--card-border)',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)'
                e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--card-border)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: action.iconBg,
                color: action.iconColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <action.icon />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--foreground)',
                  margin: 0,
                }}>
                  {action.title}
                </p>
                <p style={{
                  fontSize: '12px',
                  color: 'var(--muted-foreground)',
                  margin: 0,
                }}>
                  {action.desc}
                </p>
              </div>
              <span style={{ color: 'var(--muted-foreground)' }}>
                <Icons.ArrowRight />
              </span>
            </Link>
          ))}
        </div>

        {/* Recent Emails */}
        <div className="card" style={{ padding: 0 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--card-border)',
          }}>
            <p className="section-title">Recent emails</p>
            <Link
              href="/dashboard/log"
              style={{
                fontSize: '12px',
                color: 'var(--primary)',
                textDecoration: 'none',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              View all <Icons.ArrowRight />
            </Link>
          </div>

          {recentEmails.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p className="empty-title">No emails sent yet</p>
              <p className="empty-desc">
                Start a campaign or send a manual email
                to see your activity here
              </p>
              <Link
                href="/dashboard/campaigns/new"
                className="btn-primary"
                style={{ marginTop: '4px' }}
              >
                <Icons.Plus />
                Create campaign
              </Link>
            </div>
          ) : (
            <div className="table-container"
              style={{ border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Email</th>
                    <th>Niche</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEmails.map((email) => (
                    <tr key={email.id}>
                      <td style={{ fontWeight: '500' }}>
                        {email.business_name || '—'}
                      </td>
                      <td style={{
                        color: 'var(--muted-foreground)',
                        fontSize: '12px',
                        maxWidth: '160px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {email.recipient_email}
                      </td>
                      <td>
                        {email.niche && (
                          <span className="badge badge-purple">
                            {email.niche}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${email.status === 'sent'
                          ? 'badge-success'
                          : 'badge-danger'
                          }`}>
                          {email.status === 'sent'
                            ? '✓ Sent'
                            : '✕ Failed'}
                        </span>
                      </td>
                      <td style={{
                        color: 'var(--muted-foreground)',
                        fontSize: '12px',
                        whiteSpace: 'nowrap',
                      }}>
                        {new Date(email.sent_at)
                          .toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 900px) {
          .dashboard-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}