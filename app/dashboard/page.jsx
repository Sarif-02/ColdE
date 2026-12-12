'use client'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import GettingStarted from '@/components/dashboard/GettingStarted'
import CampaignHealth from '@/components/dashboard/CampaignHealth'

function getGreeting(name) {
  const hour = new Date().getHours()
  const firstName = name?.split(' ')[0] || 'there'
  if (hour < 12) return `Good morning, ${firstName}`
  if (hour < 17) return `Good afternoon, ${firstName}`
  return `Good evening, ${firstName}`
}

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState({
    totalSent: 0,
    sentToday: 0,
    activeCampaigns: 0,
    totalReplies: 0,
  })
  const [loadError, setLoadError] = useState('')
  const [recentLoading, setRecentLoading] = useState(true)
  const [recentEmails, setRecentEmails] = useState([])
  const [loading, setLoading] = useState(true)

  const loadStats = useCallback(async (signal) => {
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]

    const [
      { count: totalSent },
      { count: sentToday },
      { count: activeCampaigns },
      { count: totalReplies },
    ] = await Promise.all([
      supabase
        .from('emails_sent')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id),
      supabase
        .from('emails_sent')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('sent_at', `${today}T00:00:00`),
      supabase
        .from('campaigns')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'active'),
      supabase
        .from('emails_sent')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('replied', true),
    ])
    if (signal?.aborted) return

    setStats({
      totalSent: totalSent || 0,
      sentToday: sentToday || 0,
      activeCampaigns: activeCampaigns || 0,
      totalReplies: totalReplies || 0,
    })
    setLoading(false)
  }, [user])

  const loadRecentEmails = useCallback(async (signal) => {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('emails_sent')
      .select('*')
      .eq('user_id', user.id)
      .order('sent_at', { ascending: false })
      .limit(5)
    if (signal?.aborted) return
    setRecentEmails(data || [])
    if (error) setLoadError('Recent emails could not load. Refresh to try again.')
    setRecentLoading(false)
  }, [user])

  useWorkspaceLoad(loadStats, Boolean(user))
  useWorkspaceLoad(loadRecentEmails, Boolean(user))

  const metrics = [
    ['Total sent', stats.totalSent],
    ['Sent today', stats.sentToday],
    ['Active campaigns', stats.activeCampaigns],
    ['Replies', stats.totalReplies],
  ]
  return (
    <div className="work-page">
      <header className="work-heading">
        <div>
          <h1 className="page-title">{getGreeting(profile?.full_name)}</h1>
          <p className="page-subtitle">Your outreach at a glance.</p>
        </div>
        <Link className="btn-primary" href="/dashboard/campaigns/new">
          New campaign
        </Link>
      </header>
      <GettingStarted />
      <dl className="metric-ledger">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {loading ? '…' : value.toLocaleString()}
              {label === 'Replies' && stats.totalSent > 0 && (
                <small>{((100 * value) / stats.totalSent).toFixed(1)}% reply rate</small>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <CampaignHealth />
      <section className="card">
        <header className="work-heading">
          <h2 className="section-title">Recent emails</h2>
          <Link href="/dashboard/log">Open email log</Link>
        </header>
        {loadError ? (
          <p role="alert" className="alert alert-danger">
            {loadError}
          </p>
        ) : recentLoading ? (
          <p role="status">Loading recent emails…</p>
        ) : recentEmails.length ? (
          <div className="table-container" role="region" aria-label="Recent emails" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {['Business', 'Email', 'Niche', 'Status', 'Date'].map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentEmails.map((email) => (
                  <tr key={email.id}>
                    <td>{email.business_name || '—'}</td>
                    <td>{email.recipient_email}</td>
                    <td>{email.niche || '—'}</td>
                    <td>{email.status}</td>
                    <td>{new Date(email.sent_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="welcome-note">
            <h3 className="heading-5">No messages yet</h3>
            <p>
              Discovery and draft previews do not create sent messages. Check your campaign for saved businesses and review progress.
            </p>
            <Link href="/dashboard/campaigns">View campaigns</Link>
          </div>
        )}
      </section>
      <nav className="work-shortcuts" aria-label="Quick actions">
        <Link href="/dashboard/emails">Compose an email</Link>
        <Link href="/dashboard/portfolio">Add a portfolio link</Link>
        <Link href="/dashboard/campaigns">Manage campaigns</Link>
      </nav>
    </div>
  )
}
