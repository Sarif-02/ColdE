'use client'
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

}

export default function AdminEmailsPage() {
  const [emails, setEmails] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const perPage = 25

  const loadEmails = useCallback(async (signal) => {

    const supabase = createClient()
    let query = supabase
      .from('emails_sent')
      .select('id,sent_at,status,profiles(full_name,agency_name)',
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
      e.profiles?.full_name?.toLowerCase().includes(s)
    )
  })

  function exportCSV() {
    const headers = [
      'Date', 'Sent By', 'Agency',
      'Status',
    ]
    const rows = filteredEmails.map((e) => [
      new Date(e.sent_at).toLocaleDateString(),
      e.profiles?.full_name || '',
      e.profiles?.agency_name || '',
      e.status || '',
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
            {totalCount.toLocaleString()} delivery records across all users. Message content and recipients are hidden.
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="btn-secondary"
        >
          <Icons.Download />
          Export page status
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
            placeholder="Search this page by user name..."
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
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                    {filteredEmails.length === 0 && !loadError && <tr><td colSpan={3}>{search ? "No matches. Try a different search." : "Email history will appear after a user sends an email. Clear filters to see other messages."}</td></tr>}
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

    </div>
  )
}
