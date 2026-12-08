'use client'
import MessageDialog from '@/components/MessageDialog'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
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
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Eye: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
}

export default function AdminEmailsPage() {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedEmail, setSelectedEmail] = useState(null)
  const perPage = 25

  const loadEmails = useCallback(async (signal) => {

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

    const { data, count, error } = await query
    if (signal?.aborted) return
    setLoadError(error ? 'Could not load email history. Refresh to try again.' : '')
    setEmails(data || [])
    setTotalCount(count || 0)
    setLoading(false)
  }, [page, filterStatus])

  useWorkspaceLoad(loadEmails)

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

  function exportCSV() {
    const headers = [
      'Date', 'Sent By', 'Agency',
      'Business', 'Recipient', 'Niche',
      'Country', 'Status', 'Replied',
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
    <div className="workspace-view">
      {loadError && <p role="alert" className="alert alert-danger">{loadError}</p>}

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
          <h1 className="page-title">All emails</h1>
          <p className="page-subtitle">
            {totalCount.toLocaleString()} emails sent
            across all users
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

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: 'var(--space-75)',
        marginBottom: 'var(--space-200)',
        flexWrap: 'wrap',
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
            placeholder="Search by user, email, business, niche..."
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
              onClick={() => {
                setFilterStatus(f.id)
                setPage(1)
              }}
              className={`pill ${filterStatus === f.id
                ? 'active'
                : ''
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            padding: 'var(--space-600)',
          }}>
            <div className="spinner"
              style={{ width: '28px', height: '28px' }} />
          </div>
        ) : (
          <>
            <div className="table-container"
              style={{ border: 'none', borderRadius: '12px 12px 0 0' }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Sent by</th>
                    <th>Business</th>
                    <th>Recipient</th>
                    <th>Niche</th>
                    <th>Status</th>
                    <th>Replied</th>
                    <th>View</th>
                  </tr>
                </thead>
                <tbody>
                    {filteredEmails.length === 0 && !loadError && <tr><td colSpan={12}>{search ? "No matches. Try a different search." : "Email history will appear after a user sends an email. Clear filters to see other messages."}</td></tr>}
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
                      <td style={{ fontSize: 'var(--text-sm)' }}>
                        <div style={{ fontWeight: '500' }}>
                          {email.profiles?.full_name || '—'}
                        </div>
                        <div style={{
                          fontSize: 'var(--text-xs)',
                          color: 'var(--muted-foreground)',
                        }}>
                          {email.profiles?.agency_name || ''}
                        </div>
                      </td>
                      <td style={{
                        fontSize: 'var(--text-sm)',
                        maxWidth: '120px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {email.business_name || '—'}
                      </td>
                      <td style={{
                        fontSize: 'var(--text-sm)',
                        color: 'var(--muted-foreground)',
                        maxWidth: '150px',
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
                        <span className={`badge ${
                          email.status === 'sent'
                            ? 'badge-success'
                            : 'badge-danger'
                        }`}>
                          {email.status === 'sent'
                            ? '✓ Sent'
                            : '✕ Failed'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${
                          email.replied
                            ? 'badge-cyan'
                            : 'badge-gray'
                        }`}>
                          {email.replied ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td>
                        <button aria-label="View details"
                          onClick={() => setSelectedEmail(email)}
                          className="btn-icon"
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
                  onClick={() =>
                    setPage((p) => Math.max(p - 1, 1))}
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
                  Page {page} of {totalPages} —{' '}
                  {totalCount.toLocaleString()} total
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

            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 'var(--space-75)',
              marginBottom: 'var(--space-200)',
            }}>
              {[
                {
                  label: 'Sent by',
                  value: selectedEmail.profiles?.full_name || '—',
                },
                {
                  label: 'Agency',
                  value: selectedEmail.profiles?.agency_name || '—',
                },
                { label: 'To', value: selectedEmail.recipient_email },
                {
                  label: 'Business',
                  value: selectedEmail.business_name || '—',
                },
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

            {selectedEmail.email_body && (
              <div>
                <p style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--muted-foreground)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 'var(--space-50)',
                }}>
                  Body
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
                  maxHeight: '280px',
                  overflowY: 'auto',
                }}>
                  {selectedEmail.email_body}
                </pre>
              </div>
            )}
        </MessageDialog>
      )}
    </div>
  )
}
