'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AdminEmailsPage() {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedEmail, setSelectedEmail] = useState(null)
  const perPage = 25

  useEffect(() => {
    loadEmails()
  }, [page, filterStatus])

  async function loadEmails() {
    setLoading(true)
    const supabase = createClient()

    let query = supabase
      .from('emails_sent')
      .select('*, profiles(full_name, agency_name)',
        { count: 'exact' })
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

  const filteredEmails = emails.filter((e) => {
    if (!search) return true
    const s = search.toLowerCase()
    return (
      e.recipient_email?.toLowerCase().includes(s) ||
      e.business_name?.toLowerCase().includes(s) ||
      e.niche?.toLowerCase().includes(s) ||
      e.profiles?.full_name?.toLowerCase().includes(s)
    )
  })

  // Export all as CSV
  function exportCSV() {
    const headers = [
      'Date', 'Sent By', 'Agency',
      'Business', 'Recipient Email',
      'Niche', 'Country', 'Status', 'Replied',
    ]

    const rows = filteredEmails.map((e) => [
      new Date(e.sent_at).toLocaleDateString(),
      e.profiles?.full_name || '',
      e.profiles?.agency_name || '',
      e.business_name || '',
      e.recipient_email || '',
      e.niche || '',
      e.country || '',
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
    a.download = `colde-all-emails-${new Date()
      .toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const totalPages = Math.ceil(totalCount / perPage)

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
          <h1 className="page-title">All Emails</h1>
          <p className="page-subtitle">
            Every email sent across all users —{' '}
            {totalCount.toLocaleString()} total
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="btn-secondary"
        >
          📥 Export All CSV
        </button>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '20px',
        flexWrap: 'wrap',
      }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <input
            className="input"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search by user, email, business, niche..."
          />
        </div>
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
          <option value="sent">✅ Sent Only</option>
          <option value="failed">❌ Failed Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '48px',
          }}>
            <div className="spinner"
              style={{ width: '28px', height: '28px' }} />
          </div>
        ) : (
          <>
            <div className="table-container"
              style={{ borderRadius: '12px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Sent By</th>
                    <th>Business</th>
                    <th>Recipient</th>
                    <th>Niche</th>
                    <th>Country</th>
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
                      <td style={{ fontSize: '13px' }}>
                        <div style={{ fontWeight: '500' }}>
                          {email.profiles?.full_name || '—'}
                        </div>
                        <div style={{
                          fontSize: '11px',
                          color: 'var(--muted-foreground)',
                        }}>
                          {email.profiles?.agency_name || ''}
                        </div>
                      </td>
                      <td style={{
                        fontSize: '13px',
                        maxWidth: '120px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {email.business_name || '—'}
                      </td>
                      <td style={{
                        fontSize: '13px',
                        color: 'var(--muted-foreground)',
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
                        <span className={`badge ${
                          email.replied
                            ? 'badge-success'
                            : 'badge-warning'
                        }`}>
                          {email.replied ? '💬 Yes' : 'No'}
                        </span>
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
                          👁️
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
                  onClick={() =>
                    setPage((p) => Math.max(p - 1, 1))}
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
                  {' '}({totalCount.toLocaleString()} total)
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
          <div
            onClick={() => setSelectedEmail(null)}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              zIndex: 200,
            }}
          />
          <div style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '90%',
            maxWidth: '580px',
            maxHeight: '80vh',
            overflowY: 'auto',
            backgroundColor: 'var(--card)',
            borderRadius: '16px',
            padding: '24px',
            zIndex: 201,
            border: '1px solid var(--card-border)',
          }}>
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

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontSize: '13px',
              marginBottom: '16px',
            }}>
              {[
                {
                  label: 'Sent By',
                  value: selectedEmail.profiles?.full_name || '—',
                },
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
                  value: [
                    selectedEmail.city,
                    selectedEmail.country,
                  ].filter(Boolean).join(', ') || '—',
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
                {
                  label: 'Date',
                  value: new Date(selectedEmail.sent_at)
                    .toLocaleString(),
                },
              ].map((item) => (
                <div key={item.label} style={{
                  display: 'flex',
                  gap: '12px',
                }}>
                  <span style={{
                    color: 'var(--muted-foreground)',
                    minWidth: '80px',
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

            {selectedEmail.email_subject && (
              <div style={{ marginBottom: '14px' }}>
                <p style={{
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                }}>
                  Subject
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

            {selectedEmail.email_body && (
              <div>
                <p style={{
                  fontSize: '11px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '6px',
                  textTransform: 'uppercase',
                }}>
                  Body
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
                  maxHeight: '280px',
                  overflowY: 'auto',
                }}>
                  {selectedEmail.email_body}
                </pre>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}