'use client'
import { useState, useEffect } from 'react'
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
  const perPage = 20

  useEffect(() => {
    if (user) loadEmails()
  }, [user, page, filterStatus])

  async function loadEmails() {
    setLoading(true)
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

    const { data, count } = await query
    setEmails(data || [])
    setTotalCount(count || 0)
    setLoading(false)
  }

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
        `"${String(cell).replace(/"/g, '""')}"`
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

  async function markReplied(emailId, currentValue) {
    const supabase = createClient()
    await supabase
      .from('emails_sent')
      .update({ replied: !currentValue })
      .eq('id', emailId)
      .eq('user_id', user.id)
    loadEmails()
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
    <div className="animate-fade-in">

      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: '20px',
        flexWrap: 'wrap',
        gap: '12px',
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

      {/* Check Replies button after expoer Csv button*/}
      <button
        onClick={async () => {
          try {
            const res = await fetch('/api/replies/detect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
            })
            const data = await res.json()
            if (data.repliesFound > 0) {
              alert(`✅ Found ${data.repliesFound} new replies!`)
              loadEmails()
            } else {
              alert('No new replies found')
            }
          } catch {
            alert('Failed to check replies')
          }
        }}
        className="btn-secondary"
      >
        🔄 Check Replies
      </button>

      {/* Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '12px',
        marginBottom: '20px',
      }}
        className="log-stats-grid"
      >
        {statsRow.map((s) => (
          <div key={s.label} className="card-sm" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: s.bg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Icons.Mail style={{ color: s.color }} />
            </div>
            <div>
              <p style={{
                fontSize: '20px',
                fontWeight: '700',
                color: s.color,
                margin: 0,
                lineHeight: 1,
              }}>
                {s.value}
              </p>
              <p style={{
                fontSize: '11px',
                color: 'var(--muted-foreground)',
                margin: '3px 0 0',
              }}>
                {s.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: '10px',
        marginBottom: '16px',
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
          <input
            className="input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emails, businesses, niches..."
            style={{ paddingLeft: '34px' }}
          />
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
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
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '40px',
          }}>
            <div className="spinner"
              style={{ width: '28px', height: '28px' }} />
          </div>
        ) : filteredEmails.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p className="empty-title">
              {search ? 'No results found' : 'No emails sent yet'}
            </p>
            <p className="empty-desc">
              {search
                ? 'Try a different search term'
                : 'Send your first email to see it logged here'}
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
                        fontSize: '12px',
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
                      <td>
                        <button
                          onClick={() =>
                            markReplied(email.id, email.replied)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            border: email.replied
                              ? '1px solid rgba(16,185,129,0.3)'
                              : '1px solid var(--card-border)',
                            background: email.replied
                              ? 'rgba(16,185,129,0.1)'
                              : 'transparent',
                            color: email.replied
                              ? 'var(--success)'
                              : 'var(--muted-foreground)',
                            fontSize: '12px',
                            cursor: 'pointer',
                            fontWeight: email.replied ? '600' : '400',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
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
                padding: '14px 20px',
                borderTop: '1px solid var(--card-border)',
              }}>
                <button
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="btn-secondary"
                  style={{
                    fontSize: '13px',
                    opacity: page === 1 ? 0.4 : 1,
                  }}
                >
                  ← Previous
                </button>
                <span style={{
                  fontSize: '13px',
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
                    fontSize: '13px',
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
        <div
          className="modal-backdrop"
          onClick={() => setSelectedEmail(null)}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px',
            }}>
              <h3 className="section-title">Email details</h3>
              <button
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
              gap: '10px',
              marginBottom: '16px',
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
                  padding: '10px 12px',
                  background: 'var(--background)',
                  borderRadius: '8px',
                  border: '1px solid var(--card-border)',
                }}>
                  <p style={{
                    fontSize: '11px',
                    color: 'var(--muted-foreground)',
                    margin: '0 0 3px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}>
                    {item.label}
                  </p>
                  <p style={{
                    fontSize: '13px',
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
              <div style={{ marginBottom: '14px' }}>
                <p style={{
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '6px',
                }}>
                  Subject
                </p>
                <p style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--foreground)',
                  padding: '10px 14px',
                  background: 'var(--background)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '8px',
                  margin: 0,
                }}>
                  {selectedEmail.email_subject}
                </p>
              </div>
            )}

            {/* Body */}
            {selectedEmail.email_body && (
              <div style={{ marginBottom: '16px' }}>
                <p style={{
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: '6px',
                }}>
                  Email body
                </p>
                <pre style={{
                  fontFamily: 'inherit',
                  fontSize: '13px',
                  color: 'var(--foreground)',
                  lineHeight: '1.7',
                  whiteSpace: 'pre-wrap',
                  padding: '14px',
                  background: 'var(--background)',
                  border: '1px solid var(--card-border)',
                  borderRadius: '8px',
                  margin: 0,
                  maxHeight: '240px',
                  overflowY: 'auto',
                }}>
                  {selectedEmail.email_body}
                </pre>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => {
                  markReplied(
                    selectedEmail.id,
                    selectedEmail.replied
                  )
                  setSelectedEmail(null)
                }}
                className="btn-secondary"
                style={{ fontSize: '13px' }}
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
                style={{ fontSize: '13px' }}
              >
                <Icons.Copy />
                Copy email
              </button>
            </div>
          </div>
        </div>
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