'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

export default function EmailLogPage() {
  const { user } = useAuth()
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterNiche, setFilterNiche] = useState('all')
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedEmail, setSelectedEmail] = useState(null)
  const perPage = 20

  useEffect(() => {
    if (user) loadEmails()
  }, [user, page, filterStatus, filterNiche])

  async function loadEmails() {
    setLoading(true)
    const supabase = createClient()

    let query = supabase
      .from('emails_sent')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('sent_at', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1)

    // Apply filters
    if (filterStatus !== 'all') {
      query = query.eq('status', filterStatus)
    }
    if (filterNiche !== 'all') {
      query = query.eq('niche', filterNiche)
    }

    const { data, count } = await query
    setEmails(data || [])
    setTotalCount(count || 0)
    setLoading(false)
  }

  // Search filter applied on frontend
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

  // Get unique niches for filter
  const niches = [...new Set(emails.map((e) => e.niche).filter(Boolean))]

  // Export as CSV
  function exportCSV() {
    const headers = [
      'Date',
      'Business',
      'Email',
      'Niche',
      'Country',
      'City',
      'Subject',
      'Status',
      'Replied',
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
    a.download = `colde-email-log-${new Date()
      .toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Mark as replied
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
          <h1 className="page-title">Email Log</h1>
          <p className="page-subtitle">
            Complete history of every email sent —{' '}
            {totalCount.toLocaleString()} total
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="btn-secondary"
        >
          📥 Export CSV
        </button>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '20px',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}>

        {/* Search */}
        <div style={{ flex: 1, minWidth: '200px' }}>
          <input
            className="input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search by email, business, niche..."
          />
        </div>

        {/* Status Filter */}
        <select
          className="input"
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value)
            setPage(1)
          }}
          style={{ width: 'auto', minWidth: '130px' }}
        >
          <option value="all">All Status</option>
          <option value="sent">✅ Sent</option>
          <option value="failed">❌ Failed</option>
        </select>

        {/* Niche Filter */}
        {niches.length > 0 && (
          <select
            className="input"
            value={filterNiche}
            onChange={(e) => {
              setFilterNiche(e.target.value)
              setPage(1)
            }}
            style={{ width: 'auto', minWidth: '130px' }}
          >
            <option value="all">All Niches</option>
            {niches.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        )}
      </div>

      {/* Stats Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: '12px',
        marginBottom: '20px',
      }}>
        {[
          {
            label: 'Total Sent',
            value: totalCount,
            color: 'var(--primary)',
            icon: '📧',
          },
          {
            label: 'Successful',
            value: emails.filter((e) => e.status === 'sent').length,
            color: 'var(--success)',
            icon: '✅',
          },
          {
            label: 'Failed',
            value: emails.filter((e) => e.status === 'failed').length,
            color: 'var(--destructive)',
            icon: '❌',
          },
          {
            label: 'Replied',
            value: emails.filter((e) => e.replied).length,
            color: 'var(--warning)',
            icon: '💬',
          },
        ].map((stat) => (
          <div key={stat.label} className="card-sm" style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <span style={{ fontSize: '20px' }}>{stat.icon}</span>
            <div>
              <p style={{
                fontSize: '18px',
                fontWeight: '700',
                color: stat.color,
                margin: 0,
              }}>
                {stat.value}
              </p>
              <p style={{
                fontSize: '11px',
                color: 'var(--muted-foreground)',
                margin: 0,
              }}>
                {stat.label}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Email Table */}
      <div className="card" style={{ padding: 0 }}>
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
          <div style={{
            textAlign: 'center',
            padding: '48px',
          }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>
              📭
            </div>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
            }}>
              {search
                ? 'No emails match your search'
                : 'No emails sent yet'}
            </p>
          </div>
        ) : (
          <>
            <div className="table-container"
              style={{ borderRadius: '12px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Business</th>
                    <th>Email</th>
                    <th>Niche</th>
                    <th>Country</th>
                    <th>Status</th>
                    <th>Replied</th>
                    <th>Actions</th>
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
                        <br />
                        <span style={{ fontSize: '11px' }}>
                          {new Date(email.sent_at)
                            .toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                        </span>
                      </td>
                      <td style={{
                        fontWeight: '500',
                        maxWidth: '150px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {email.business_name || '—'}
                      </td>
                      <td style={{
                        color: 'var(--muted-foreground)',
                        fontSize: '13px',
                        maxWidth: '180px',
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
                      <td style={{
                        fontSize: '13px',
                        color: 'var(--muted-foreground)',
                      }}>
                        {email.country || '—'}
                      </td>
                      <td>
                        <span className={`badge ${
                          email.status === 'sent'
                            ? 'badge-success'
                            : 'badge-danger'
                        }`}>
                          {email.status === 'sent'
                            ? '✅ Sent'
                            : '❌ Failed'}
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
                              ? '1px solid var(--success)'
                              : '1px solid var(--border)',
                            backgroundColor: email.replied
                              ? 'rgba(34,197,94,0.1)'
                              : 'transparent',
                            color: email.replied
                              ? 'var(--success)'
                              : 'var(--muted-foreground)',
                            fontSize: '12px',
                            cursor: 'pointer',
                            fontWeight: email.replied ? '600' : '400',
                          }}
                        >
                          {email.replied ? '💬 Yes' : 'No'}
                        </button>
                      </td>
                      <td>
                        <button
                          onClick={() => setSelectedEmail(email)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid var(--border)',
                            backgroundColor: 'var(--secondary)',
                            color: 'var(--foreground)',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          👁️ View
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
                padding: '16px 20px',
                borderTop: '1px solid var(--border)',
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
        <>
          {/* Backdrop */}
          <div
            onClick={() => setSelectedEmail(null)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              zIndex: 200,
            }}
          />

          {/* Modal */}
          <div style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '80vh',
            overflowY: 'auto',
            backgroundColor: 'var(--card)',
            borderRadius: '16px',
            padding: '24px',
            zIndex: 201,
            border: '1px solid var(--card-border)',
          }}>

            {/* Modal Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '20px',
            }}>
              <h3 style={{
                fontSize: '16px',
                fontWeight: '700',
                color: 'var(--foreground)',
                margin: 0,
              }}>
                📧 Email Details
              </h3>
              <button
                onClick={() => setSelectedEmail(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--muted-foreground)',
                  cursor: 'pointer',
                  fontSize: '20px',
                }}
              >
                ✕
              </button>
            </div>

            {/* Details */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '20px',
              fontSize: '14px',
            }}>
              {[
                {
                  label: 'To',
                  value: selectedEmail.recipient_email,
                },
                {
                  label: 'Business',
                  value: selectedEmail.business_name || '—',
                },
                {
                  label: 'Niche',
                  value: selectedEmail.niche || '—',
                },
                {
                  label: 'Location',
                  value: [selectedEmail.city, selectedEmail.country]
                    .filter(Boolean).join(', ') || '—',
                },
                {
                  label: 'Sent At',
                  value: new Date(selectedEmail.sent_at)
                    .toLocaleString(),
                },
                {
                  label: 'Status',
                  value: selectedEmail.status === 'sent'
                    ? '✅ Sent'
                    : '❌ Failed',
                },
                {
                  label: 'Replied',
                  value: selectedEmail.replied ? '💬 Yes' : 'No',
                },
              ].map((item) => (
                <div key={item.label} style={{
                  display: 'flex',
                  gap: '12px',
                }}>
                  <span style={{
                    color: 'var(--muted-foreground)',
                    minWidth: '80px',
                    fontSize: '13px',
                  }}>
                    {item.label}:
                  </span>
                  <span style={{
                    color: 'var(--foreground)',
                    fontWeight: '500',
                  }}>
                    {item.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Subject */}
            {selectedEmail.email_subject && (
              <div style={{ marginBottom: '16px' }}>
                <p style={{
                  fontSize: '12px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '6px',
                }}>
                  SUBJECT
                </p>
                <p style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--foreground)',
                  padding: '10px 14px',
                  backgroundColor: 'var(--muted)',
                  borderRadius: '8px',
                  margin: 0,
                }}>
                  {selectedEmail.email_subject}
                </p>
              </div>
            )}

            {/* Email Body */}
            {selectedEmail.email_body && (
              <div>
                <p style={{
                  fontSize: '12px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '6px',
                }}>
                  EMAIL BODY
                </p>
                <pre style={{
                  fontFamily: 'inherit',
                  fontSize: '13px',
                  color: 'var(--foreground)',
                  lineHeight: '1.7',
                  whiteSpace: 'pre-wrap',
                  padding: '14px',
                  backgroundColor: 'var(--muted)',
                  borderRadius: '8px',
                  margin: 0,
                  maxHeight: '300px',
                  overflowY: 'auto',
                }}>
                  {selectedEmail.email_body}
                </pre>
              </div>
            )}

            {/* Actions */}
            <div style={{
              display: 'flex',
              gap: '10px',
              marginTop: '20px',
            }}>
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
                {selectedEmail.replied
                  ? '✕ Mark Not Replied'
                  : '💬 Mark as Replied'}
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
                📋 Copy Email
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}