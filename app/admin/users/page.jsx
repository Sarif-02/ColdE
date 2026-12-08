'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

const Icons = {
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Mail: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Target: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  ),
  MessageCircle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Save: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  ),
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [userEmails, setUserEmails] = useState([])
  const [userCampaigns, setUserCampaigns] = useState([])
  const [userStats, setUserStats] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [actionMsg, setActionMsg] = useState('')
  const [newLimit, setNewLimit] = useState('')

  useEffect(() => { loadUsers() }, [])

  async function loadUsers() {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('profiles')
      .select('id,full_name,agency_name,role,daily_limit,created_at,sender_email,sender_connected')
      .order('created_at', { ascending: false })
    setLoadError(error ? 'Could not load users. Refresh to try again.' : '')
    setUsers(data || [])
    setLoading(false)
  }

  async function loadUserDetail(user) {
    setSelectedUser(user)
    setNewLimit(user.daily_limit || 50)
    setLoadingDetail(true)
    setUserEmails([])
    setUserCampaigns([])
    setUserStats(null)

    const supabase = createClient()
    const [
      { data: emails, count: emailCount },
      { data: campaigns },
      { count: replyCount },
      { count: failedCount },
    ] = await Promise.all([
      supabase.from('emails_sent')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id)
        .order('sent_at', { ascending: false })
        .limit(8),
      supabase.from('campaigns')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase.from('emails_sent')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('replied', true),
      supabase.from('emails_sent')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'failed'),
    ])

    setUserEmails(emails || [])
    setUserCampaigns(campaigns || [])
    setUserStats({
      totalEmails: emailCount || 0,
      replies: replyCount || 0,
      failed: failedCount || 0,
      campaigns: campaigns?.length || 0,
    })
    setLoadingDetail(false)
  }

  async function changeRole(userId, newRole) {
    const {error}=await fetch('/api/admin/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:userId,role:newRole})}).then(r=>r.json()).catch(()=>({error:true}))
    if (error) { setLoadError('Could not save this account change. Try again.'); return }
    setLoadError('')
    setActionMsg(`Role updated to ${newRole}`)
    setSelectedUser((prev) =>
      prev ? { ...prev, role: newRole } : prev
    )
    loadUsers()
    setTimeout(() => setActionMsg(''), 3000)
  }

  async function changeLimit(userId) {
    const {error}=await fetch('/api/admin/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:userId,daily_limit:Number(newLimit)})}).then(r=>r.json()).catch(()=>({error:true}))
    if (error) { setLoadError('Could not save this account change. Try again.'); return }
    setLoadError('')
    setActionMsg(`Daily limit updated to ${newLimit}`)
    loadUsers()
    setTimeout(() => setActionMsg(''), 3000)
  }

  const filteredUsers = users.filter((u) => {
    if (!search) return true
    const s = search.toLowerCase()
    return (
      u.full_name?.toLowerCase().includes(s) ||
      u.agency_name?.toLowerCase().includes(s)
    )
  })

  return (
    <div className="workspace-view">
      {loadError && <p role="alert" className="alert alert-danger">{loadError}</p>}

      <div className="page-header">
        <h1 className="page-title">All users</h1>
        <p className="page-subtitle">
          {users.length} registered users
        </p>
      </div>

      {actionMsg && (
        <div role="status" className="alert alert-success"
          style={{ marginBottom: 'var(--space-200)' }}>
          {actionMsg}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: selectedUser ? '1fr 380px' : '1fr',
        gap: 'var(--space-200)',
        alignItems: 'start',
      }}
        className="admin-users-layout"
      >

        {/* Users List */}
        <div>
          <div style={{
            position: 'relative',
            marginBottom: 'var(--space-100)',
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
              placeholder="Search by name or agency..."
              style={{ paddingLeft: 'var(--space-400)' }}
            />
          </div>

          <div className="card" style={{ padding: 0 }}>
            {loading ? (
              <div className="loading-rows" role="status"><span className="sr-only">Loading records…</span><div className="skeleton" /><div className="skeleton short" /></div>
            ) : (
              <div className="table-container"
                style={{ border: 'none', borderRadius: 'var(--radius-sm)' }}>
                <table>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Agency</th>
                      <th>Role</th>
                      <th>Daily limit</th>
                      <th>Sender</th>
                      <th>View</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 && !loadError && <tr><td colSpan={12}>{search ? "No matches. Try a different search." : "New signups will appear here."}</td></tr>}
                    {filteredUsers.map((user) => (
                      <tr
                        key={user.id}
                        style={{
                          backgroundColor:
                            selectedUser?.id === user.id
                              ? 'var(--accent-soft)'
                              : 'transparent',
                        }}
                      >
                        <td>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-75)',
                          }}>
                            <div style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              background:
                                'var(--accent)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--on-accent)',
                              fontSize: 'var(--text-xs)',
                              fontWeight: '700',
                              flexShrink: 0,
                            }}>
                              {user.full_name?.charAt(0)
                                ?.toUpperCase() || 'U'}
                            </div>
                            <span style={{
                              fontSize: 'var(--text-sm)',
                              fontWeight: '500',
                            }}>
                              {user.full_name || 'Unknown'}
                            </span>
                          </div>
                        </td>
                        <td style={{
                          fontSize: 'var(--text-sm)',
                          color: 'var(--muted-foreground)',
                        }}>
                          {user.agency_name || '—'}
                        </td>
                        <td>
                          <span className={`badge ${
                            user.role === 'admin'
                              ? 'badge-warning'
                              : user.role === 'suspended'
                                ? 'badge-danger'
                                : 'badge-success'
                          }`}>
                            {user.role || 'user'}
                          </span>
                        </td>
                        <td style={{
                          fontSize: 'var(--text-sm)',
                          color: 'var(--muted-foreground)',
                        }}>
                          {user.daily_limit || 50}/day
                        </td>
                        <td>
                          <span style={{
                            fontSize: 'var(--text-xs)',
                            color: user.sender_connected
                              ? 'var(--success)'
                              : 'var(--destructive)',
                            fontWeight: '600',
                          }}>
                            {user.sender_connected
                              ? '✓ Connected'
                              : '✕ None'}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => loadUserDetail(user)}
                            className="btn-secondary"
                            style={{
                              fontSize: 'var(--text-sm)',
                              padding: 'var(--space-50) var(--space-75)',
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* User Detail Panel */}
        {selectedUser && (
          <div className="card" style={{ position: 'sticky', top: '76px' }}>

            {/* Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 'var(--space-200)',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-75)',
              }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background:
                    'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--on-accent)',
                  fontWeight: '700',
                  fontSize: 'var(--text-sm)',
                }}>
                  {selectedUser.full_name?.charAt(0)
                    ?.toUpperCase() || 'U'}
                </div>
                <div>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    margin: 0,
                  }}>
                    {selectedUser.full_name || 'Unknown'}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                  }}>
                    {selectedUser.agency_name || 'No agency'}
                  </p>
                </div>
              </div>
              <button aria-label="Close"
                onClick={() => setSelectedUser(null)}
                className="btn-icon"
              >
                <Icons.X />
              </button>
            </div>

            {loadingDetail ? (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                padding: 'var(--space-300)',
              }}>
                <div className="spinner"
                  style={{ width: '22px', height: '22px' }} />
              </div>
            ) : (
              <>
                {/* Stats */}
                {userStats && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 'var(--space-75)',
                    marginBottom: 'var(--space-200)',
                  }}>
                    {[
                      {
                        label: 'Emails',
                        value: userStats.totalEmails,
                        icon: Icons.Mail,
                        color: 'var(--primary)',
                        bg: 'var(--icon-bg-primary)',
                      },
                      {
                        label: 'Replies',
                        value: userStats.replies,
                        icon: Icons.MessageCircle,
                        color: 'var(--success)',
                        bg: 'var(--icon-bg-success)',
                      },
                      {
                        label: 'Failed',
                        value: userStats.failed,
                        icon: Icons.Mail,
                        color: 'var(--destructive)',
                        bg: 'var(--icon-bg-danger)',
                      },
                      {
                        label: 'Campaigns',
                        value: userStats.campaigns,
                        icon: Icons.Target,
                        color: 'var(--warning)',
                        bg: 'var(--icon-bg-warning)',
                      },
                    ].map((s) => (
                      <div key={s.label} style={{
                        padding: 'var(--space-75)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--background)',
                        border: '1px solid var(--card-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-75)',
                      }}>
                        <div style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: 'var(--radius-sm)',
                          background: s.bg,
                          color: s.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <s.icon />
                        </div>
                        <div>
                          <p style={{
                            fontSize: 'var(--text-base)',
                            fontWeight: '700',
                            color: s.color,
                            margin: 0,
                            lineHeight: 1,
                          }}>
                            {s.value}
                          </p>
                          <p style={{
                            fontSize: 'var(--text-xs)',
                            color: 'var(--muted-foreground)',
                            margin: 'var(--space-25) 0 0',
                          }}>
                            {s.label}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Role Control */}
                <div style={{ marginBottom: 'var(--space-100)' }}>
                  <label className="label"
                    style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-50)' }}>
                    Change role
                  </label>
                  <div style={{
                    display: 'flex',
                    gap: 'var(--space-50)',
                  }}>
                    {['user', 'admin', 'suspended'].map((role) => (
                      <button
                        key={role}
                        onClick={() =>
                          changeRole(selectedUser.id, role)}
                        className={`pill ${selectedUser.role === role
                          ? 'active'
                          : ''
                          }`}
                        style={{
                          flex: 1,
                          justifyContent: 'center',
                          textTransform: 'capitalize',
                        }}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Limit Control */}
                <div style={{ marginBottom: 'var(--space-200)' }}>
                  <label htmlFor="newLimit" className="label"
                    style={{ fontSize: 'var(--text-xs)', marginBottom: 'var(--space-50)' }}>
                    Daily email limit
                  </label>
                  <div style={{ display: 'flex', gap: 'var(--space-75)' }}>
                    <input id="newLimit"
                      className="input"
                      type="number"
                      value={newLimit}
                      onChange={(e) => setNewLimit(e.target.value)}
                      min="1"
                      max="500"
                    />
                    <button
                      onClick={() => changeLimit(selectedUser.id)}
                      className="btn-primary"
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      <Icons.Save />
                      Save
                    </button>
                  </div>
                </div>

                {/* Sender Email */}
                <div style={{
                  padding: 'var(--space-75) var(--space-100)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--background)',
                  border: '1px solid var(--card-border)',
                  marginBottom: 'var(--space-200)',
                  fontSize: 'var(--text-sm)',
                }}>
                  <span style={{ color: 'var(--muted-foreground)' }}>
                    Sender:{' '}
                  </span>
                  <span style={{
                    color: selectedUser.sender_connected
                      ? 'var(--success)'
                      : 'var(--destructive)',
                    fontWeight: '600',
                  }}>
                    {selectedUser.sender_connected
                      ? `✓ ${selectedUser.sender_email}`
                      : '✕ Not connected'}
                  </span>
                </div>

                {/* Recent Emails */}
                <div>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    marginBottom: 'var(--space-75)',
                  }}>
                    Recent emails
                  </p>
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-50)',
                    maxHeight: '180px',
                    overflowY: 'auto',
                  }}>
                    {userEmails.length === 0 ? (
                      <p style={{
                        fontSize: 'var(--text-sm)',
                        color: 'var(--muted-foreground)',
                        fontStyle: 'normal',
                      }}>
                        No emails sent yet
                      </p>
                    ) : userEmails.map((email) => (
                      <div key={email.id} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-75)',
                        padding: 'var(--space-75) var(--space-75)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--background)',
                        fontSize: 'var(--text-sm)',
                      }}>
                        <span className={`badge ${
                          email.status === 'sent'
                            ? 'badge-success'
                            : 'badge-danger'
                        }`}
                          style={{ flexShrink: 0, fontSize: 'var(--text-xs)' }}>
                          {email.status === 'sent' ? '✓' : '✕'}
                        </span>
                        <div style={{
                          flex: 1,
                          overflow: 'hidden',
                        }}>
                          <p style={{
                            margin: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            color: 'var(--foreground)',
                            fontSize: 'var(--text-xs)',
                          }}>
                            {email.recipient_email}
                          </p>
                          <p style={{
                            margin: 0,
                            color: 'var(--muted-foreground)',
                            fontSize: 'var(--text-xs)',
                          }}>
                            {email.niche} •{' '}
                            {new Date(email.sent_at)
                              .toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Campaigns */}
                {userCampaigns.length > 0 && (
                  <div style={{ marginTop: 'var(--space-100)' }}>
                    <p style={{
                      fontSize: 'var(--text-sm)',
                      fontWeight: '600',
                      color: 'var(--foreground)',
                      marginBottom: 'var(--space-75)',
                    }}>
                      Campaigns
                    </p>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--space-50)',
                    }}>
                      {userCampaigns.map((c) => (
                        <div key={c.id} style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: 'var(--space-75) var(--space-75)',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--background)',
                          fontSize: 'var(--text-sm)',
                        }}>
                          <span style={{
                            color: 'var(--foreground)',
                            fontWeight: '500',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1,
                            marginRight: 'var(--space-75)',
                          }}>
                            {c.niche} — {c.country}
                          </span>
                          <span className={`badge ${
                            c.status === 'active'
                              ? 'badge-success'
                              : 'badge-warning'
                          }`}
                            style={{ fontSize: 'var(--text-xs)' }}>
                            {c.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <style jsx global>{`
        @media (max-width: 1024px) {
          .admin-users-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}
