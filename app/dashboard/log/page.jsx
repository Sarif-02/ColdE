'use client'
import MessageDialog from '@/components/MessageDialog'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

const Icons = {
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Download: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  Mail: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  X: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  MessageCircle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Eye: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  Copy: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
}

export default function EmailLogPage() {
  const { user } = useAuth()
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedEmail, setSelectedEmail] = useState(null)
  const [replyNotice, setReplyNotice] = useState('')
  const [checking, setChecking] = useState(false)
  const [syncAvailable, setSyncAvailable] = useState(false)
  useWorkspaceLoad(useCallback(async (signal) => {
    const result = await fetch('/api/sender/connect', { signal })
      .then(response => response.ok ? response.json() : null)
      .catch(() => null)
    if (!signal.aborted) setSyncAvailable(Boolean(result?.replySync))
  }, []), Boolean(user))
  const [loadError, setLoadError] = useState('')
  const perPage = 20

  const loadEmails = useCallback(async (signal) => {

    const supabase = createClient()
    let query = supabase
      .from('emails_sent')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('sent_at', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1)

    if (filterStatus !== 'all') {
      query = query.eq('status', filterStatus)
    }

    const { data, count, error } = await query
    if (signal?.aborted) return
    setLoadError(error ? 'Could not load email history. Refresh to try again.' : '')
    setEmails(data || [])
    setTotalCount(count || 0)
    setLoading(false)
  }, [user, page, filterStatus])

  useWorkspaceLoad(loadEmails, Boolean(user))

  const filteredEmails = emails.filter((email) => {
    if (!search) return true
    const s = search.toLowerCase()
    return (
      email.recipient_email?.toLowerCase().includes(s) ||
      email.business_name?.toLowerCase().includes(s) ||
      email.niche?.toLowerCase().includes(s) ||
      email.country?.toLowerCase().includes(s)
    )
  })

  function exportCSV() {
    const headers = [
      'Date', 'Business', 'Email', 'Niche',
      'Country', 'City', 'Subject', 'Status', 'Replied',
    ]
    const rows = filteredEmails.map((e) => [
      new Date(e.sent_at).toLocaleDateString(),
      e.business_name || '',
      e.recipient_email || '',
      e.niche || '',
      e.country || '',
      e.city || '',
      e.email_subject || '',
      e.status || '',
      e.replied ? 'Yes' : 'No',
    ])
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) =>
        `"${String(cell).replace(/^(\s*[=+@-]|[\t\r])/g, "'$1").replace(/"/g, '""')}"`
      ).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `colde-log-${new Date()
      .toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function recordEvent(id,action) {
    const response=await fetch('/api/email-log',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,action})}).catch(()=>null)
    if(!response?.ok){setLoadError('Could not record the message outcome.');return false}
    await loadEmails();return true
  }
  async function markReplied(emailId, currentValue) {
    return recordEvent(emailId,currentValue?'undo_reply':'replied')
  }

  const totalPages = Math.ceil(totalCount / perPage)

  const statsRow = [
    {
      label: 'Total',
      value: totalCount,
      color: 'var(--primary)',
      bg: 'var(--icon-bg-primary)',
    },
    {
      label: 'Sent',
      value: emails.filter((e) => e.status === 'sent').length,
      color: 'var(--success)',
      bg: 'var(--icon-bg-success)',
    },
    {
      label: 'Failed',
      value: emails.filter((e) => e.status === 'failed').length,
      color: 'var(--destructive)',
      bg: 'var(--icon-bg-danger)',
    },
    {
      label: 'Replied',
      value: emails.filter((e) => e.replied).length,
      color: 'var(--secondary)',
      bg: 'var(--icon-bg-cyan)',
    },
  ]

  return (
    <div className="workspace-view">

      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: 'var(--space-200)',
        flexWrap: 'wrap',
        gap: 'var(--space-100)',
      }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Email log</h1>
          <p className="page-subtitle">
            {totalCount.toLocaleString()} emails sent in total
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="btn-secondary"
        >
          <Icons.Download />
          Export CSV
        </button>
      </div>

      {syncAvailable ? <button
        disabled={checking}
        onClick={async () => {
          setChecking(true)
          try {
            const res = await fetch('/api/replies/detect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
            })
            const data = await res.json()
            if (!res.ok || data.error) throw new Error(data.error || 'Unable to sync replies.')
            if(data.failed){
              setReplyNotice(`Found ${data.repliesFound} replies. Could not check ${data.failed} threads. Check your Gmail connection.`)
              if(data.repliesFound) loadEmails()
            } else if (data.repliesFound > 0) {
              setReplyNotice(`Found ${data.repliesFound} new replies.`)
              loadEmails()
            } else if (data.skipped) {
              setReplyNotice(`Checked ${data.checked} threads. Skipped ${data.skipped} checked or in progress within the last minute.`)
            } else {
              setReplyNotice(data.checked ? 'No new replies found in the checked threads.' : 'No campaign threads awaiting a reply.')
            }
          } catch (error) {
            setReplyNotice(error.message || 'Could not check replies.')
          } finally { setChecking(false) }
        }}
        className="btn-secondary"
      >
        {checking ? 'Checking replies…' : 'Check replies'}
      </button> : <p className="alert alert-info">
        Gmail reply checks are unavailable. Open a sent message and choose <strong>Mark as replied</strong> to stop pending follow-ups.
      </p>}

      {replyNotice && <p role="status" className="alert alert-info">{replyNotice}</p>}
      {loadError && <p role="alert" className="alert alert-danger">{loadError}</p>}
      <dl className="metric-ledger log-ledger">{statsRow.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{loading ? '…' : stat.value}</dd></div>)}</dl>
      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: 'var(--space-75)',
        marginBottom: 'var(--space-200)',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}>
        <div style={{
          flex: 1,
          minWidth: '200px',
          position: 'relative',
        }}>
          <span style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--muted-foreground)',
            display: 'flex',
          }}>
            <Icons.Search />
          </span>
          <input aria-label="Search"
            className="input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emails, businesses, niches..."
            style={{ paddingLeft: 'var(--space-400)' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-50)' }}>
          {[
            { id: 'all', label: 'All' },
            { id: 'sent', label: '✓ Sent' },
            { id: 'failed', label: '✕ Failed' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => { setFilterStatus(f.id); setPage(1) }}
              className={`pill ${filterStatus === f.id ? 'active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="loading-rows" role="status"><span className="sr-only">Loading records…</span><div className="skeleton" /><div className="skeleton short" /></div>
        ) : filteredEmails.length === 0 ? (
          <div className="empty-state">

            <p className="empty-title">
              {search || filterStatus !== 'all' ? 'No matching emails' : 'No emails sent yet'}
            </p>
            <p className="empty-desc">
              {search || filterStatus !== 'all'
                ? 'Change the status filter or try a different search'
                : <Link href="/dashboard/emails">Compose your first email</Link>}
            </p>
          </div>
        ) : (
          <>
            <div className="table-container"
              style={{ border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Business</th>
                    <th>Email</th>
                    <th>Niche</th>
                    <th>Status</th>
                    <th>Replied</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmails.map((email) => (
                    <tr key={email.id}>
                      <td style={{
                        fontSize: 'var(--text-sm)',
                        color: 'var(--muted-foreground)',
                        whiteSpace: 'nowrap',
                      }}>
                        {new Date(email.sent_at)
                          .toLocaleDateString()}
                      </td>
                      <td style={{
                        fontWeight: '500',
                        maxWidth: '140px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {email.business_name || '—'}
                      </td>
                      <td style={{
                        color: 'var(--muted-foreground)',
                        fontSize: 'var(--text-sm)',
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
                      <td>
                        <button
                          onClick={() =>
                            markReplied(email.id, email.replied)}
                          style={{
                            padding: 'var(--space-50) var(--space-75)',
                            borderRadius: '999px',
                            border: email.replied
                              ? '1px solid var(--success-soft)'
                              : '1px solid var(--card-border)',
                            background: email.replied
                              ? 'var(--success-soft)'
                              : 'transparent',
                            color: email.replied
                              ? 'var(--success)'
                              : 'var(--muted-foreground)',
                            fontSize: 'var(--text-sm)',
                            cursor: 'pointer',
                            fontWeight: email.replied ? '600' : '400',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-50)',
                          }}
                        >
                          {email.replied
                            ? <><Icons.Check /> Yes</>
                            : 'No'}
                        </button>
                      </td>
                      <td>
                        <button
                          onClick={() => setSelectedEmail(email)}
                          className="btn-icon"
                          title="View email"
                        >
                          <Icons.Eye />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-100) var(--space-200)',
                borderTop: '1px solid var(--card-border)',
              }}>
                <button
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="btn-secondary"
                  style={{
                    fontSize: 'var(--text-sm)',
                    opacity: page === 1 ? 0.4 : 1,
                  }}
                >
                  ← Previous
                </button>
                <span style={{
                  fontSize: 'var(--text-sm)',
                  color: 'var(--muted-foreground)',
                }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() =>
                    setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page === totalPages}
                  className="btn-secondary"
                  style={{
                    fontSize: 'var(--text-sm)',
                    opacity: page === totalPages ? 0.4 : 1,
                  }}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Email Detail Modal */}
      {selectedEmail && (
        <MessageDialog onClose={() => setSelectedEmail(null)}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 'var(--space-200)',
            }}>
              <h3 className="section-title">Email details</h3>
              <button aria-label="Close"
                onClick={() => setSelectedEmail(null)}
                className="btn-icon"
              >
                <Icons.X />
              </button>
            </div>

            {/* Meta Info */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-75)',
              marginBottom: 'var(--space-200)',
            }}>
              {[
                { label: 'To', value: selectedEmail.recipient_email },
                { label: 'Business', value: selectedEmail.business_name || '—' },
                { label: 'Niche', value: selectedEmail.niche || '—' },
                {
                  label: 'Location',
                  value: [selectedEmail.city, selectedEmail.country]
                    .filter(Boolean).join(', ') || '—',
                },
                {
                  label: 'Status',
                  value: selectedEmail.status === 'sent'
                    ? '✓ Sent'
                    : '✕ Failed',
                },
                {
                  label: 'Date',
                  value: new Date(selectedEmail.sent_at)
                    .toLocaleString(),
                },
              ].map((item) => (
                <div key={item.label} style={{
                  padding: 'var(--space-75) var(--space-100)',
                  background: 'var(--background)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--card-border)',
                }}>
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    margin: '0 0 var(--space-25)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}>
                    {item.label}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '500',
                    color: 'var(--foreground)',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Subject */}
            {selectedEmail.email_subject && (
              <div style={{ marginBottom: 'var(--space-100)' }}>
                <p style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--muted-foreground)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 'var(--space-50)',
                }}>
                  Subject
                </p>
                <p style={{
                  fontSize: 'var(--text-sm)',
                  fontWeight: '600',
                  color: 'var(--foreground)',
                  padding: 'var(--space-75) var(--space-100)',
                  background: 'var(--background)',
                  border: '1px solid var(--card-border)',
                  borderRadius: 'var(--radius-sm)',
                  margin: 0,
                }}>
                  {selectedEmail.email_subject}
                </p>
              </div>
            )}

            {/* Body */}
            {selectedEmail.email_body && (
              <div style={{ marginBottom: 'var(--space-200)' }}>
                <p style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--muted-foreground)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 'var(--space-50)',
                }}>
                  Email body
                </p>
                <pre style={{
                  fontFamily: 'inherit',
                  fontSize: 'var(--text-sm)',
                  color: 'var(--foreground)',
                  lineHeight: '1.7',
                  whiteSpace: 'pre-wrap',
                  padding: 'var(--space-100)',
                  background: 'var(--background)',
                  border: '1px solid var(--card-border)',
                  borderRadius: 'var(--radius-sm)',
                  margin: 0,
                  maxHeight: '240px',
                  overflowY: 'auto',
                }}>
                  {selectedEmail.email_body}
                </pre>
              </div>
            )}

            <button className="btn-secondary" onClick={async()=>{if(window.confirm('Confirm a permanent bounce and suppress this address?') && await recordEvent(selectedEmail.id,'permanent_bounce'))setSelectedEmail(null)}}>Record permanent bounce</button>
            {/* Actions */}
            <div style={{ display: 'flex', gap: 'var(--space-75)' }}>
              <button
                onClick={() => {
                  markReplied(
                    selectedEmail.id,
                    selectedEmail.replied
                  )
                  setSelectedEmail(null)
                }}
                className="btn-secondary"
                style={{ fontSize: 'var(--text-sm)' }}
              >
                <Icons.MessageCircle />
                {selectedEmail.replied
                  ? 'Mark not replied'
                  : 'Mark as replied'}
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Subject: ${selectedEmail.email_subject}\n\n${selectedEmail.email_body}`
                  )
                }}
                className="btn-secondary"
                style={{ fontSize: 'var(--text-sm)' }}
              >
                <Icons.Copy />
                Copy email
              </button>
            </div>
        </MessageDialog>
      )}

      <style jsx global>{`
        @media (max-width: 640px) {
          .log-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </div>
  )
}
