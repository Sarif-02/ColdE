'use client'
import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState({
    totalSent: 0,
    sentToday: 0,
    totalCampaigns: 0,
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

    // Total emails sent
    const { count: totalSent } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    // Sent today
    const { count: sentToday } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('sent_at', `${today}T00:00:00`)

    // Total campaigns
    const { count: totalCampaigns } = await supabase
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    // Active campaigns
    const { count: activeCampaigns } = await supabase
      .from('campaigns')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'active')

    // Total replies
    const { count: totalReplies } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('replied', true)

    setStats({
      totalSent: totalSent || 0,
      sentToday: sentToday || 0,
      totalCampaigns: totalCampaigns || 0,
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

  // Stat cards data
  const statCards = [
    {
      label: 'Total Emails Sent',
      value: stats.totalSent,
      icon: '📧',
      color: '#6c47ff',
    },
    {
      label: 'Sent Today',
      value: stats.sentToday,
      icon: '📅',
      color: '#22c55e',
    },
    {
      label: 'Active Campaigns',
      value: stats.activeCampaigns,
      icon: '🎯',
      color: '#f59e0b',
    },
    {
      label: 'Replies Received',
      value: stats.totalReplies,
      icon: '💬',
      color: '#06b6d4',
    },
  ]

  // tamperarely code remove it 
  console.log('Profile role:', profile?.role)
  console.log('Full profile:', profile)
  //----------- just to check which role is assign to me 

  return (
    <div className="animate-fade-in">

      {/* Welcome Message */}
      <div className="page-header">
        <h1 className="page-title">
          Welcome back, {profile?.full_name?.split(' ')[0] || 'there'} 👋
        </h1>
        <p className="page-subtitle">
          Here's what's happening with your outreach campaigns
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '32px',
      }}>
        {statCards.map((stat) => (
          <div key={stat.label} className="stat-card">
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <span className="stat-label">{stat.label}</span>
              <span style={{ fontSize: '20px' }}>{stat.icon}</span>
            </div>
            <div className="stat-value" style={{ color: stat.color }}>
              {loading ? (
                <div className="animate-pulse">--</div>
              ) : (
                stat.value.toLocaleString()
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '16px',
        marginBottom: '32px',
      }}>

        {/* Start Campaign */}
        <div className="card" style={{
          background: 'linear-gradient(135deg, rgba(108,71,255,0.1), rgba(167,139,250,0.05))',
          border: '1px solid rgba(108,71,255,0.2)',
        }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>🎯</div>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: 'var(--foreground)',
            marginBottom: '8px',
          }}>
            Start a Campaign
          </h3>
          <p style={{
            fontSize: '13px',
            color: 'var(--muted-foreground)',
            marginBottom: '16px',
            lineHeight: '1.5',
          }}>
            Set up an automated campaign to find businesses and send personalized emails
          </p>
          <Link href="/dashboard/campaigns/new" className="btn-primary">
            Create Campaign
          </Link>
        </div>

        {/* Send Manual Email */}
        <div className="card">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>✉️</div>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: 'var(--foreground)',
            marginBottom: '8px',
          }}>
            Send Manual Email
          </h3>
          <p style={{
            fontSize: '13px',
            color: 'var(--muted-foreground)',
            marginBottom: '16px',
            lineHeight: '1.5',
          }}>
            Send a single or bulk email manually to test or reach specific targets
          </p>
          <Link href="/dashboard/emails" className="btn-secondary">
            Send Email
          </Link>
        </div>

        {/* Add Portfolio */}
        <div className="card">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>🔗</div>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: 'var(--foreground)',
            marginBottom: '8px',
          }}>
            Add Portfolio Link
          </h3>
          <p style={{
            fontSize: '13px',
            color: 'var(--muted-foreground)',
            marginBottom: '16px',
            lineHeight: '1.5',
          }}>
            Add your portfolio or product links so AI can reference them in emails
          </p>
          <Link href="/dashboard/portfolio" className="btn-secondary">
            Add Links
          </Link>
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
            fontSize: '16px',
            fontWeight: '700',
            color: 'var(--foreground)',
          }}>
            Recent Emails Sent
          </h3>
          <Link href="/dashboard/log" style={{
            fontSize: '13px',
            color: 'var(--primary)',
            textDecoration: 'none',
            fontWeight: '600',
          }}>
            View All →
          </Link>
        </div>

        {recentEmails.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '32px',
            color: 'var(--muted-foreground)',
          }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>📭</div>
            <p style={{ fontSize: '14px' }}>
              No emails sent yet. Start a campaign to begin!
            </p>
          </div>
        ) : (
          <div className="table-container">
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
                    <td style={{ color: 'var(--muted-foreground)' }}>
                      {email.recipient_email}
                    </td>
                    <td>
                      <span className="badge badge-purple">
                        {email.niche || '—'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${email.status === 'sent'
                        ? 'badge-success'
                        : 'badge-danger'
                        }`}>
                        {email.status === 'sent' ? '✅ Sent' : '❌ Failed'}
                      </span>
                    </td>
                    <td style={{ color: 'var(--muted-foreground)', fontSize: '13px' }}>
                      {new Date(email.sent_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}