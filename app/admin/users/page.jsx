'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)
  const [userEmails, setUserEmails] = useState([])
  const [userCampaigns, setUserCampaigns] = useState([])
  const [userStatsData, setUserStatsData] = useState(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [actionMsg, setActionMsg] = useState('')

  useEffect(() => {
    loadUsers()
  }, [])

  async function loadUsers() {
    const supabase = createClient()
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })

    setUsers(data || [])
    setLoading(false)
  }

  async function loadUserDetail(user) {
    setSelectedUser(user)
    setLoadingDetail(true)
    setUserEmails([])
    setUserCampaigns([])
    setUserStatsData(null)

    const supabase = createClient()

    // Get their emails
    const { data: emails, count: emailCount } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('sent_at', { ascending: false })
      .limit(10)

    // Get their campaigns
    const { data: campaigns } = await supabase
      .from('campaigns')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    // Get reply count
    const { count: replyCount } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('replied', true)

    // Get failed count
    const { count: failedCount } = await supabase
      .from('emails_sent')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'failed')

    setUserEmails(emails || [])
    setUserCampaigns(campaigns || [])
    setUserStatsData({
      totalEmails: emailCount || 0,
      replies: replyCount || 0,
      failed: failedCount || 0,
      campaigns: campaigns?.length || 0,
    })

    setLoadingDetail(false)
  }

  // Change user role
  async function changeRole(userId, newRole) {
    const supabase = createClient()
    await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId)

    setActionMsg(`✅ Role updated to ${newRole}`)
    loadUsers()
    if (selectedUser?.id === userId) {
      setSelectedUser((prev) => ({ ...prev, role: newRole }))
    }
    setTimeout(() => setActionMsg(''), 3000)
  }

  // Change daily limit
  async function changeLimit(userId, newLimit) {
    const supabase = createClient()
    await supabase
      .from('profiles')
      .update({ daily_limit: parseInt(newLimit) })
      .eq('id', userId)

    setActionMsg(`✅ Daily limit updated to ${newLimit}`)
    loadUsers()
    setTimeout(() => setActionMsg(''), 3000)
  }

  // Suspend user — set role to suspended
  async function suspendUser(userId) {
    await changeRole(userId, 'suspended')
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
    <div className="animate-fade-in">

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">All Users</h1>
        <p className="page-subtitle">
          {users.length} total users on the platform
        </p>
      </div>

      {/* Action Message */}
      {actionMsg && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '8px',
          backgroundColor: 'rgba(34,197,94,0.1)',
          border: '1px solid rgba(34,197,94,0.2)',
          color: 'var(--success)',
          fontSize: '13px',
          marginBottom: '16px',
        }}>
          {actionMsg}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: selectedUser ? '1fr 1fr' : '1fr',
        gap: '24px',
        alignItems: 'start',
      }}
        className="admin-users-grid"
      >

        {/* Users List */}
        <div>
          {/* Search */}
          <div style={{ marginBottom: '16px' }}>
            <input
              className="input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Search users by name or agency..."
            />
          </div>

          {/* Table */}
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
            ) : (
              <div className="table-container"
                style={{ borderRadius: '12px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Agency</th>
                      <th>Role</th>
                      <th>Limit</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr
                        key={user.id}
                        style={{
                          cursor: 'pointer',
                          backgroundColor:
                            selectedUser?.id === user.id
                              ? 'rgba(108,71,255,0.05)'
                              : 'transparent',
                        }}
                      >
                        <td>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                          }}>
                            <div style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              background:
                                'linear-gradient(135deg, #6c47ff, #a78bfa)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontSize: '11px',
                              fontWeight: '700',
                              flexShrink: 0,
                            }}>
                              {user.full_name?.charAt(0)
                                ?.toUpperCase() || 'U'}
                            </div>
                            <span style={{
                              fontSize: '13px',
                              fontWeight: '500',
                            }}>
                              {user.full_name || 'Unknown'}
                            </span>
                          </div>
                        </td>
                        <td style={{
                          fontSize: '13px',
                          color: 'var(--muted-foreground)',
                        }}>
                          {user.agency_name || '—'}
                        </td>
                        <td>
                          <span className={`badge ${
                            user.role === 'admin'
                              ? 'badge-purple'
                              : user.role === 'suspended'
                                ? 'badge-danger'
                                : 'badge-success'
                          }`}>
                            {user.role || 'user'}
                          </span>
                        </td>
                        <td style={{
                          fontSize: '13px',
                          color: 'var(--muted-foreground)',
                        }}>
                          {user.daily_limit || 50}/day
                        </td>
                        <td>
                          <button
                            onClick={() => loadUserDetail(user)}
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
          <div>
            <div className="card">

              {/* Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}>
                  <div style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background:
                      'linear-gradient(135deg, #6c47ff, #a78bfa)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: '700',
                    fontSize: '16px',
                  }}>
                    {selectedUser.full_name?.charAt(0)
                      ?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <h3 style={{
                      fontSize: '16px',
                      fontWeight: '700',
                      color: 'var(--foreground)',
                      margin: 0,
                    }}>
                      {selectedUser.full_name || 'Unknown'}
                    </h3>
                    <p style={{
                      fontSize: '12px',
                      color: 'var(--muted-foreground)',
                      margin: 0,
                    }}>
                      {selectedUser.agency_name || 'No agency'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--muted-foreground)',
                    cursor: 'pointer',
                    fontSize: '18px',
                  }}
                >
                  ✕
                </button>
              </div>

              {/* User Stats */}
              {loadingDetail ? (
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  padding: '20px',
                }}>
                  <div className="spinner"
                    style={{ width: '24px', height: '24px' }} />
                </div>
              ) : userStatsData && (
                <>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '10px',
                    marginBottom: '20px',
                  }}>
                    {[
                      {
                        label: 'Emails Sent',
                        value: userStatsData.totalEmails,
                        color: 'var(--primary)',
                      },
                      {
                        label: 'Replies',
                        value: userStatsData.replies,
                        color: 'var(--success)',
                      },
                      {
                        label: 'Failed',
                        value: userStatsData.failed,
                        color: 'var(--destructive)',
                      },
                      {
                        label: 'Campaigns',
                        value: userStatsData.campaigns,
                        color: 'var(--warning)',
                      },
                    ].map((s) => (
                      <div key={s.label} className="card-sm"
                        style={{ textAlign: 'center' }}>
                        <p style={{
                          fontSize: '20px',
                          fontWeight: '700',
                          color: s.color,
                          margin: 0,
                        }}>
                          {s.value}
                        </p>
                        <p style={{
                          fontSize: '11px',
                          color: 'var(--muted-foreground)',
                          margin: 0,
                        }}>
                          {s.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Admin Controls */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    marginBottom: '20px',
                  }}>

                    {/* Change Role */}
                    <div>
                      <label className="label"
                        style={{ fontSize: '12px' }}>
                        Change Role
                      </label>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                      }}>
                        {['user', 'admin', 'suspended'].map((role) => (
                          <button
                            key={role}
                            onClick={() =>
                              changeRole(selectedUser.id, role)}
                            style={{
                              flex: 1,
                              padding: '6px',
                              borderRadius: '6px',
                              border: selectedUser.role === role
                                ? '2px solid var(--primary)'
                                : '1px solid var(--border)',
                              backgroundColor:
                                selectedUser.role === role
                                  ? 'rgba(108,71,255,0.1)'
                                  : 'var(--secondary)',
                              color: selectedUser.role === role
                                ? 'var(--primary)'
                                : 'var(--muted-foreground)',
                              fontSize: '12px',
                              cursor: 'pointer',
                              textTransform: 'capitalize',
                              fontWeight:
                                selectedUser.role === role
                                  ? '600'
                                  : '400',
                            }}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Change Daily Limit */}
                    <div>
                      <label className="label"
                        style={{ fontSize: '12px' }}>
                        Daily Email Limit
                      </label>
                      <div style={{
                        display: 'flex',
                        gap: '8px',
                      }}>
                        <input
                          className="input"
                          type="number"
                          defaultValue={
                            selectedUser.daily_limit || 50}
                          min="1"
                          max="500"
                          id="limitInput"
                        />
                        <button
                          onClick={() => {
                            const val = document
                              .getElementById('limitInput').value
                            changeLimit(selectedUser.id, val)
                          }}
                          className="btn-primary"
                          style={{ whiteSpace: 'nowrap' }}
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sender Email */}
                  <div style={{
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--muted)',
                    marginBottom: '20px',
                    fontSize: '13px',
                  }}>
                    <span style={{
                      color: 'var(--muted-foreground)',
                    }}>
                      Sender Email:{' '}
                    </span>
                    <span style={{
                      color: selectedUser.sender_connected
                        ? 'var(--success)'
                        : 'var(--destructive)',
                      fontWeight: '600',
                    }}>
                      {selectedUser.sender_connected
                        ? `✅ ${selectedUser.sender_email}`
                        : '❌ Not connected'}
                    </span>
                  </div>

                  {/* Recent Emails */}
                  <div>
                    <h4 style={{
                      fontSize: '13px',
                      fontWeight: '700',
                      color: 'var(--foreground)',
                      marginBottom: '10px',
                    }}>
                      Recent Emails Sent
                    </h4>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                    }}>
                      {userEmails.length === 0 ? (
                        <p style={{
                          fontSize: '13px',
                          color: 'var(--muted-foreground)',
                        }}>
                          No emails sent yet
                        </p>
                      ) : userEmails.map((email) => (
                        <div key={email.id} style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--muted)',
                          fontSize: '12px',
                        }}>
                          <span className={`badge ${
                            email.status === 'sent'
                              ? 'badge-success'
                              : 'badge-danger'
                          }`}>
                            {email.status === 'sent'
                              ? '✅'
                              : '❌'}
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
                            }}>
                              {email.recipient_email}
                            </p>
                            <p style={{
                              margin: 0,
                              color: 'var(--muted-foreground)',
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
                    <div style={{ marginTop: '16px' }}>
                      <h4 style={{
                        fontSize: '13px',
                        fontWeight: '700',
                        color: 'var(--foreground)',
                        marginBottom: '10px',
                      }}>
                        Their Campaigns
                      </h4>
                      <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}>
                        {userCampaigns.map((c) => (
                          <div key={c.id} style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--muted)',
                            fontSize: '12px',
                          }}>
                            <span style={{
                              color: 'var(--foreground)',
                              fontWeight: '500',
                            }}>
                              {c.niche} — {c.country}
                            </span>
                            <span className={`badge ${
                              c.status === 'active'
                                ? 'badge-success'
                                : 'badge-warning'
                            }`}>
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
          </div>
        )}
      </div>

      <style jsx global>{`
        @media (max-width: 900px) {
          .admin-users-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}