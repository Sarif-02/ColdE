'use client'
import { Suspense, useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

const Icons = {
  User: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Mail: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Lock: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Trash: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  ),
  Building: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
  Server: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="2" y="2" width="20" height="8" rx="2" />
      <rect x="2" y="14" width="20" height="8" rx="2" />
      <line x1="6" y1="6" x2="6.01" y2="6" />
      <line x1="6" y1="18" x2="6.01" y2="18" />
    </svg>
  ),
}

function SettingsContent() {
  const { user, profile } = useAuth()

  const router=useRouter()
  const searchParams = useSearchParams()

  const error = searchParams.get('error')
  const connected = searchParams.get('connected')

  const tab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(error || connected || tab === 'email' ? 'email' : tab === 'password' ? 'password' : 'profile')

  // Profile
  const [fullNameOverride, setFullName] = useState(null)
  const fullName = fullNameOverride ?? profile?.full_name ?? ''
  const [agencyNameOverride, setAgencyName] = useState(null)
  const agencyName = agencyNameOverride ?? profile?.agency_name ?? ''
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')

  // Email
  const [senderEmailOverride, setSenderEmail] = useState(null)
  const senderEmail = senderEmailOverride ?? profile?.sender_email ?? ''
  const [smtpHost, setSmtpHost] = useState('')
  const [smtpPort, setSmtpPort] = useState('587')
  const [smtpUser, setSmtpUser] = useState('')
  const [smtpPass, setSmtpPass] = useState('')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailMsg, setEmailMsg] = useState('')
  const [emailConnectedOverride, setEmailConnected] = useState(null)
  const [senderStatus, setSenderStatus] = useState(null)
  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    fetch('/api/sender/connect', { signal: controller.signal })
      .then(async response => {
        const result = await response.json()
        if (!response.ok) throw Error(result.error)
        if (!controller.signal.aborted) setSenderStatus({ ...result, connected: Boolean(result.sender) })
      })
      .catch(error => {
        if (!controller.signal.aborted) setSenderStatus({ error: error.message })
      })
    return () => controller.abort()
  }, [user])
  const emailConnected = emailConnectedOverride ?? senderStatus?.connected ?? false
  const [selectedMethod, setEmailMethod] = useState('gmail')
  const emailMethod = senderStatus?.gmail ? selectedMethod : 'smtp'
  const [replyOptIn, setReplyOptIn] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function deleteAccount(event) {
    event.preventDefault()
    const body = JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))
    setDeleting(true)
    setDeleteError('')
    try {
      const response = await fetch('/api/account', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body })
      const result = await response.json()
      if (!response.ok || !result.deleted) {
        setDeleteError(result.error || 'Could not confirm deletion. Contact support.')
        return
      }
      await createClient().auth.signOut({ scope: 'local' }).catch(() => {})
      router.replace(result.googleRemovalRequired ? '/support?remove=google' : '/')
    } catch {
      setDeleteError('Could not confirm deletion. Please check your account or contact support.')
    } finally {
      setDeleting(false)
    }
  }

  // Password
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState('')


  async function saveProfile(e) {
    e.preventDefault()
    setProfileSaving(true)
    setProfileMsg('')
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, agency_name: agencyName })
      .eq('id', user.id)
    setProfileMsg(error ? 'Failed to save.' : 'Profile saved.')
    setProfileSaving(false)
    setTimeout(() => setProfileMsg(''), 3000)
  }

  async function saveEmailSettings(e) {
    e.preventDefault()
    setEmailSaving(true)
    setEmailMsg('')
    const {error}=await fetch('/api/sender/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'connect',senderEmail,smtpHost,smtpPort,smtpUser,smtpPass})}).then(r=>r.json()).catch(()=>({error:'Connection failed.'}))
    if (error) {
      setEmailMsg(error)
    } else {
      setEmailMsg('Sender email connected.')
      setEmailConnected(true)
      setSmtpPass('')
    }
    setEmailSaving(false)
    setTimeout(() => setEmailMsg(''), 3000)
  }

  async function removeSenderEmail() {
    if (!window.confirm('Disconnect this sender? Queued messages may resume after reconnection. Removing Google access may also disconnect other ColdE sessions using that Google account.')) return
    const {error,message}=await fetch('/api/sender/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'disconnect'})}).then(r=>r.json()).catch(()=>({error:'Disconnection failed.'}))
    if(error){setEmailMsg(error);return}
    setEmailMsg(message || 'Sender disconnected.')
    setSenderEmail('')
    setSenderStatus(previous => ({ ...previous, sender: null, replySync: false }))
    setEmailConnected(false)
    setSmtpHost('')
    setSmtpUser('')
    setSmtpPass('')
  }

  async function changePassword(e) {
    e.preventDefault()
    setPasswordSaving(true)
    setPasswordMsg('')
    if (newPassword !== confirmPassword) {
      setPasswordMsg('Passwords do not match.')
      setPasswordSaving(false)
      return
    }
    if (newPassword.length < 8) {
      setPasswordMsg('Password must be at least 8 characters.')
      setPasswordSaving(false)
      return
    }
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setPasswordMsg(error ? 'Failed to update.' : 'Password updated.')
    if (!error) { setNewPassword(''); setConfirmPassword('') }
    setPasswordSaving(false)
    setTimeout(() => setPasswordMsg(''), 3000)
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: Icons.User },
    { id: 'email', label: 'Sender Email', icon: Icons.Mail },
    { id: 'password', label: 'Password', icon: Icons.Lock },
  ]


  return (

    <div className="workspace-view">

      {connected === 'success' && emailConnected && senderStatus?.sender?.provider === 'gmail' && <p role="status" className="alert alert-success">Gmail connected. Delivery still requires recipient permission, message approval and an enabled country.</p>}
      {error && <p role="alert" className="alert alert-danger">{({
        gmail_schema: 'Mailbox setup is incomplete. Contact support.',
        gmail_access: 'Check your account access or wait a minute before reconnecting. Mailbox connections are unavailable in the discovery beta.',
        gmail_config: 'Gmail configuration is incomplete. Contact the workspace administrator.',
        gmail_state: 'This connection request expired. Start again from Settings.',
        gmail_denied: 'Gmail permission was declined. Choose Connect Gmail to try again.',
        gmail_no_code: 'Google returned without a connection code. Start the connection again.',
        gmail_token_failed: 'Google could not authorize this mailbox. Connect Gmail again.',
        gmail_profile_failed: 'ColdE could not read the Gmail address. Reconnect and allow mailbox access.',
        gmail_save_failed: 'ColdE could not save the sender connection. Connect Gmail again.',
        gmail_unexpected: 'Gmail connection was interrupted. Start the connection again.',
      })[error] || 'Could not connect Gmail. Try connecting your mailbox again.'}</p>}
        {senderStatus?.error && <p role="alert" className="alert alert-warning">{senderStatus.error}</p>}
        {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">
          Manage your account and sender email
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '200px 1fr',
        gap: 'var(--space-200)',
        alignItems: 'start',
      }}
        className="settings-grid"
      >

        {/* Tab Navigation */}
        <div className="card" style={{ padding: 'var(--space-75)' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              aria-pressed={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-75)',
                width: '100%',
                padding: 'var(--space-75) var(--space-100)',
                borderRadius: 'var(--radius-sm)',
                border: 'none',
                backgroundColor: activeTab === tab.id
                  ? 'var(--accent-soft)'
                  : 'transparent',
                color: activeTab === tab.id
                  ? 'var(--primary)'
                  : 'var(--muted-foreground)',
                fontSize: 'var(--text-sm)',
                fontWeight: activeTab === tab.id ? '600' : '500',
                cursor: 'pointer',
                transition: 'transform var(--motion-position) var(--ease-out)',
                textAlign: 'left',
                marginBottom: 'var(--space-25)',
              }}
            >
              <span style={{
                color: activeTab === tab.id
                  ? 'var(--primary)'
                  : 'var(--muted-foreground)',
                display: 'flex',
              }}>
                <tab.icon />
              </span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div>

          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="card">
              <div style={{ marginBottom: 'var(--space-200)' }}>
                <h2 className="section-title">Profile information</h2>
                <p style={{
                  fontSize: 'var(--text-sm)',
                  color: 'var(--muted-foreground)',
                  marginTop: 'var(--space-50)',
                }}>
                  Update your name and agency details
                </p>
              </div>

              {/* Avatar */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-200)',
                padding: 'var(--space-200)',
                background: 'var(--background)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--card-border)',
                marginBottom: 'var(--space-200)',
              }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--on-accent)',
                  fontWeight: '700',
                  fontSize: 'var(--text-xl)',
                  flexShrink: 0,
                }}>
                  {fullName?.charAt(0)?.toUpperCase() || 'S'}
                </div>
                <div>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    margin: 0,
                  }}>
                    {fullName || 'Your Name'}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--muted-foreground)',
                    margin: 'var(--space-25) 0 0',
                  }}>
                    {user?.email}
                  </p>
                </div>
              </div>

              <form onSubmit={saveProfile}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 'var(--space-100)',
                }}
                  className="profile-grid"
                >
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="fullName" className="label">Full name</label>
                    <div style={{ position: 'relative' }}>
                      <span style={{
                        position: 'absolute', left: '10px',
                        top: '50%', transform: 'translateY(-50%)',
                        color: 'var(--muted-foreground)', display: 'flex',
                      }}>
                        <Icons.User />
                      </span>
                      <input id="fullName"
                        className="input"
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        style={{ paddingLeft: 'var(--space-400)' }}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="agencyName" className="label">Agency name</label>
                    <div style={{ position: 'relative' }}>
                      <span style={{
                        position: 'absolute', left: '10px',
                        top: '50%', transform: 'translateY(-50%)',
                        color: 'var(--muted-foreground)', display: 'flex',
                      }}>
                        <Icons.Building />
                      </span>
                      <input id="agencyName"
                        className="input"
                        type="text"
                        value={agencyName}
                        onChange={(e) => setAgencyName(e.target.value)}
                        placeholder="Your agency"
                        style={{ paddingLeft: 'var(--space-400)' }}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: 'var(--space-100)' }}>
                  <label htmlFor="accountEmail" className="label">Email address</label>
                  <input id="accountEmail"
                    className="input"
                    type="email"
                    value={user?.email || ''}
                    disabled
                    style={{ opacity: 0.5, cursor: 'not-allowed' }}
                  />
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    marginTop: 'var(--space-50)',
                  }}>
                    Email cannot be changed here
                  </p>
                </div>

                {profileMsg && (
                  <div role="status" className={`alert ${profileMsg === 'Profile saved.'
                    ? 'alert-success' : 'alert-danger'}`}
                    style={{ marginBottom: 'var(--space-100)' }}>
                    {profileMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={profileSaving}
                >
                  {profileSaving ? (
                    <>
                      <div className="spinner"
                        style={{ width: '14px', height: '14px' }} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Icons.Check />
                      Save profile
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* EMAIL TAB */}
          {activeTab === 'email' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-100)',
            }}>

              {/* Connected Banner */}
              {emailMsg && <p role="status" className="alert alert-info">{emailMsg}</p>}
              {!senderStatus && <p role="status">Checking sender access…</p>}
              {emailConnected && (
                <div style={{
                  padding: 'var(--space-100) var(--space-200)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--success-soft)',
                  border: '1px solid var(--success-soft)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 'var(--space-100)',
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-75)',
                  }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--success-soft)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--success)',
                    }}>
                      <Icons.Check />
                    </div>
                    <div>
                      <p style={{
                        fontWeight: '600',
                        color: 'var(--success)',
                        fontSize: 'var(--text-sm)',
                        margin: 0,
                      }}>
                        Sender email connected
                      </p>
                      <p style={{
                        fontSize: 'var(--text-sm)',
                        color: 'var(--muted-foreground)',
                        margin: 'var(--space-25) 0 0',
                      }}>
                        {senderStatus?.sender?.email || senderEmail}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={removeSenderEmail}
                    className="btn-danger"
                    style={{
                      fontSize: 'var(--text-sm)',
                      padding: 'var(--space-50) var(--space-100)',
                    }}
                  >
                    <Icons.Trash />
                    Remove
                  </button>
                </div>
              )}

              {emailConnected && <p>
                {senderStatus?.replySync
                  ? 'Gmail reply checks are enabled for campaign messages sent since this connection.'
                  : 'Automatic reply checks are off. Mark replies in the Email log to stop pending follow-ups.'}
                {' '}<Link href="/dashboard/log">Open Email log</Link>
              </p>}
              {senderStatus && !senderStatus.error && !senderStatus.gmail && !senderStatus.smtp && (
                <p className="alert alert-info">
                  {senderStatus.allowed
                    ? 'No sender provider is configured. Contact support before connecting a mailbox.'
                    : 'Mailbox connections and sending are unavailable for this account. The discovery beta covers research and drafts.'}
                  {' '}<Link href="/support">Support</Link>
                </p>
              )}
              {!emailConnected && (senderStatus?.gmail || senderStatus?.smtp) && <div className="card">
                <div style={{ marginBottom: 'var(--space-200)' }}>
                  <h2 className="section-title">
                    Connect sender email
                  </h2>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    color: 'var(--muted-foreground)',
                    marginTop: 'var(--space-50)',
                  }}>
                    Use a mailbox you control for requested information and authorized client service only.
                  </p>
                </div>

                {/* Method Selector */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 'var(--space-75)',
                  marginBottom: 'var(--space-200)',
                }}>
                  {[
                    {
                      id: 'gmail',
                      label: 'Gmail OAuth',
                      desc: 'Google permission required',
                    },
                    {
                      id: 'smtp',
                      label: 'Custom SMTP',
                      desc: 'Approved hosts only',
                    },
                  ].filter(method => senderStatus[method.id]).map((method) => (
                    <button
                      key={method.id}
                      aria-pressed={emailMethod === method.id}
                    onClick={() => setEmailMethod(method.id)}
                      style={{
                        padding: 'var(--space-100)',
                        borderRadius: 'var(--radius-sm)',
                        border: emailMethod === method.id
                          ? '2px solid var(--primary)'
                          : '1px solid var(--card-border)',
                        background: emailMethod === method.id
                          ? 'var(--accent-soft)'
                          : 'var(--background)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'transform var(--motion-position) var(--ease-out)',
                      }}
                    >

                      <p style={{
                        fontSize: 'var(--text-sm)',
                        fontWeight: '600',
                        color: 'var(--foreground)',
                        margin: '0 0 var(--space-25)',
                      }}>
                        {method.label}
                      </p>
                      <p style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--muted-foreground)',
                        margin: 0,
                      }}>
                        {method.desc}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Gmail Method */}
                {emailMethod === 'gmail' && (
                  <div>
                    <div className="alert alert-info"
                      style={{ marginBottom: 'var(--space-200)' }}>
                      Google shares your verified email address and lets ColdE send approved messages
                      on your behalf, including while you are offline. ColdE encrypts your tokens
                      and keeps message and thread IDs in your workspace. Google may restrict access
                      to test users. <Link href="/privacy#google">Read how ColdE uses Google data</Link>.
                    </div>
                    {senderStatus.metadata && <label className="form-group">
                      <span><input type="checkbox" checked={replyOptIn} onChange={event => setReplyOptIn(event.target.checked)} /> Check Gmail replies for new campaign messages</span>
                      This optional permission covers mailbox metadata. ColdE requests sender headers, IDs,
                      labels and times only for known campaign threads to stop follow-ups. It does not
                      read bodies. Leave this unchecked to record replies manually.
                    </label>}
                    <a href={senderStatus.metadata && replyOptIn ? '/api/gmail/connect?replies=1' : '/api/gmail/connect'} className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                      Connect Gmail account
                    </a>
                  </div>
                )}


                {/* SMTP Method */}
                {emailMethod === 'smtp' && (
                  <form onSubmit={saveEmailSettings}>
                    <div className="form-group">
                      <label htmlFor="senderEmail" className="label">
                        Sender email address
                      </label>
                      <div style={{ position: 'relative' }}>
                        <span style={{
                          position: 'absolute', left: '10px',
                          top: '50%', transform: 'translateY(-50%)',
                          color: 'var(--muted-foreground)',
                          display: 'flex',
                        }}>
                          <Icons.Mail />
                        </span>
                        <input id="senderEmail"
                          className="input"
                          type="email"
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          placeholder="hello@youragency.com"
                          style={{ paddingLeft: 'var(--space-400)' }}
                          required
                        />
                      </div>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 100px',
                      gap: 'var(--space-100)',
                    }}>
                      <div className="form-group">
                        <label htmlFor="smtpHost" className="label">SMTP host</label>
                        <div style={{ position: 'relative' }}>
                          <span style={{
                            position: 'absolute', left: '10px',
                            top: '50%', transform: 'translateY(-50%)',
                            color: 'var(--muted-foreground)',
                            display: 'flex',
                          }}>
                            <Icons.Server />
                          </span>
                          <input id="smtpHost"
                            className="input"
                            type="text"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            placeholder="Approved mail server"
                            style={{ paddingLeft: 'var(--space-400)' }}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label htmlFor="smtpPort" className="label">Port</label>
                        <input id="smtpPort"
                          className="input"
                          type="text"
                          value={smtpPort}
                          onChange={(e) => setSmtpPort(e.target.value)}
                          placeholder="587"
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="smtpUser" className="label">SMTP username</label>
                      <input id="smtpUser"
                        className="input"
                        type="text"
                        value={smtpUser}
                        onChange={(e) => setSmtpUser(e.target.value)}
                        placeholder="your@email.com"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="smtpPass" className="label">App password</label>
                      <input id="smtpPass"
                        className="input"
                        type="password"
                        value={smtpPass}
                        onChange={(e) => setSmtpPass(e.target.value)}
                        placeholder="16 character app password"
                        required
                      />
                      <p style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--muted-foreground)',
                        marginTop: 'var(--space-50)',
                        lineHeight: '1.5',
                      }}>
                        Use a dedicated app password from an approved provider. Never enter your main password.
                      </p>
                    </div>

                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={emailSaving}
                      style={{
                        width: '100%',
                        justifyContent: 'center',
                      }}
                    >
                      {emailSaving ? (
                        <>
                          <div className="spinner"
                            style={{ width: '14px', height: '14px' }} />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <Icons.Check />
                          Save and connect
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>}
            </div>
          )}

          {/* PASSWORD TAB */}
          {activeTab === 'password' && (
            <div className="card">
              <div style={{ marginBottom: 'var(--space-200)' }}>
                <h2 className="section-title">Change password</h2>
                <p style={{
                  fontSize: 'var(--text-sm)',
                  color: 'var(--muted-foreground)',
                  marginTop: 'var(--space-50)',
                }}>
                  Choose a strong password of at least 8 characters
                </p>
              </div>

              <form onSubmit={changePassword}
                style={{ maxWidth: '400px' }}>
                <div className="form-group">
                  <label htmlFor="newPassword" className="label">New password</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{
                      position: 'absolute', left: '10px',
                      top: '50%', transform: 'translateY(-50%)',
                      color: 'var(--muted-foreground)', display: 'flex',
                    }}>
                      <Icons.Lock />
                    </span>
                    <input id="newPassword"
                      className="input"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      style={{ paddingLeft: 'var(--space-400)' }}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword" className="label">Confirm new password</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{
                      position: 'absolute', left: '10px',
                      top: '50%', transform: 'translateY(-50%)',
                      color: 'var(--muted-foreground)', display: 'flex',
                    }}>
                      <Icons.Lock />
                    </span>
                    <input id="confirmPassword"
                      className="input"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      style={{ paddingLeft: 'var(--space-400)' }}
                      required
                    />
                  </div>
                </div>

                {passwordMsg && (
                  <div role="status" className={`alert ${passwordMsg === 'Password updated.'
                    ? 'alert-success' : 'alert-danger'}`}
                    style={{ marginBottom: 'var(--space-100)' }}>
                    {passwordMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={passwordSaving}
                >
                  {passwordSaving ? (
                    <>
                      <div className="spinner"
                        style={{ width: '14px', height: '14px' }} />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Icons.Check />
                      Update password
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'password' && <details className="card">
        <summary>Delete account</summary>
        <p>Deletion permanently removes your sign-in and active workspace, including sender credentials.
          It cannot recall delivered mail. Resolve outstanding deliveries first.
          {' '}<Link href="/privacy#retention">What happens to your data</Link>
        </p>
        <form className="form-group" onSubmit={deleteAccount}>
          <label>Current password (Google users may sign in again within five minutes)
            <input className="input" name="password" type="password" autoComplete="current-password" />
          </label>
          <label>Type DELETE to confirm
            <input className="input" name="confirmation" required pattern="DELETE" />
          </label>
          {deleteError && <p role="alert" className="alert alert-danger">{deleteError}</p>}
          <button disabled={deleting} className="btn-danger">
            {deleting ? 'Deleting…' : 'Permanently delete account'}
          </button>
        </form>
      </details>}
      <style jsx global>{`
        @media (max-width: 768px) {
          .settings-grid {
            grid-template-columns: 1fr !important;
          }
          .profile-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}
export default function SettingsPage() {
  return <Suspense fallback={<p role="status">Loading settings…</p>}><SettingsContent /></Suspense>
}
