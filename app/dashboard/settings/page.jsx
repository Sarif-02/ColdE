'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

export default function SettingsPage() {
  const { user, profile } = useAuth()
  const [activeTab, setActiveTab] = useState('profile')

  // Profile state
  const [fullName, setFullName] = useState('')
  const [agencyName, setAgencyName] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')

  // Sender email state
  const [senderEmail, setSenderEmail] = useState('')
  const [smtpHost, setSmtpHost] = useState('')
  const [smtpPort, setSmtpPort] = useState('587')
  const [smtpUser, setSmtpUser] = useState('')
  const [smtpPass, setSmtpPass] = useState('')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailMsg, setEmailMsg] = useState('')
  const [emailConnected, setEmailConnected] = useState(false)
  const [emailMethod, setEmailMethod] = useState('gmail')

  // Password state
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMsg, setPasswordMsg] = useState('')

  // Load profile data on mount
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setAgencyName(profile.agency_name || '')
      setSenderEmail(profile.sender_email || '')
      setEmailConnected(profile.sender_connected || false)
    }
  }, [profile])

  // Save profile info
  async function saveProfile(e) {
    e.preventDefault()
    setProfileSaving(true)
    setProfileMsg('')

    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        agency_name: agencyName,
      })
      .eq('id', user.id)

    if (error) {
      setProfileMsg('❌ Failed to save. Try again.')
    } else {
      setProfileMsg('✅ Profile saved successfully!')
    }
    setProfileSaving(false)

    // Clear message after 3 seconds
    setTimeout(() => setProfileMsg(''), 3000)
  }

  // Connect Gmail via OAuth
  async function connectGmail() {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: 'https://www.googleapis.com/auth/gmail.send',
      },
    })
  }

  // Save custom SMTP email
  async function saveEmailSettings(e) {
    e.preventDefault()
    setEmailSaving(true)
    setEmailMsg('')

    const supabase = createClient()

    // Save to profiles table
    // Note: In production encrypt the password
    const { error } = await supabase
      .from('profiles')
      .update({
        sender_email: senderEmail,
        sender_connected: true,
        sender_email_token: JSON.stringify({
          method: emailMethod,
          smtp_host: smtpHost,
          smtp_port: smtpPort,
          smtp_user: smtpUser,
          smtp_pass: smtpPass,
        }),
      })
      .eq('id', user.id)

    if (error) {
      setEmailMsg('❌ Failed to save email settings.')
    } else {
      setEmailMsg('✅ Sender email connected successfully!')
      setEmailConnected(true)
    }

    setEmailSaving(false)
    setTimeout(() => setEmailMsg(''), 3000)
  }

  // Remove sender email
  async function removeSenderEmail() {
    const supabase = createClient()
    await supabase
      .from('profiles')
      .update({
        sender_email: null,
        sender_connected: false,
        sender_email_token: null,
      })
      .eq('id', user.id)

    setSenderEmail('')
    setEmailConnected(false)
    setEmailMsg('✅ Sender email removed.')
    setTimeout(() => setEmailMsg(''), 3000)
  }

  // Change password
  async function changePassword(e) {
    e.preventDefault()
    setPasswordSaving(true)
    setPasswordMsg('')

    if (newPassword !== confirmPassword) {
      setPasswordMsg('❌ Passwords do not match.')
      setPasswordSaving(false)
      return
    }

    if (newPassword.length < 8) {
      setPasswordMsg('❌ Password must be at least 8 characters.')
      setPasswordSaving(false)
      return
    }

    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (error) {
      setPasswordMsg('❌ Failed to update password.')
    } else {
      setPasswordMsg('✅ Password updated successfully!')
      setNewPassword('')
      setConfirmPassword('')
    }

    setPasswordSaving(false)
    setTimeout(() => setPasswordMsg(''), 3000)
  }

  const tabs = [
    { id: 'profile', label: '👤 Profile' },
    { id: 'email', label: '📧 Sender Email' },
    { id: 'password', label: '🔒 Password' },
  ]

  return (
    <div className="animate-fade-in">

      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">
          Manage your account and sender email
        </p>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: '4px',
        marginBottom: '24px',
        borderBottom: '1px solid var(--border)',
        overflowX: 'auto',
      }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 20px',
              border: 'none',
              borderBottom: activeTab === tab.id
                ? '2px solid var(--primary)'
                : '2px solid transparent',
              backgroundColor: 'transparent',
              color: activeTab === tab.id
                ? 'var(--primary)'
                : 'var(--muted-foreground)',
              fontWeight: activeTab === tab.id ? '600' : '400',
              fontSize: '14px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==================== */}
      {/* TAB 1 — PROFILE      */}
      {/* ==================== */}
      {activeTab === 'profile' && (
        <div className="card" style={{ maxWidth: '520px' }}>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '700',
            marginBottom: '20px',
            color: 'var(--foreground)',
          }}>
            Profile Information
          </h3>

          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label className="label">Full Name</label>
              <input
                className="input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>

            <div className="form-group">
              <label className="label">Agency Name</label>
              <input
                className="input"
                type="text"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                placeholder="Your agency name"
              />
            </div>

            <div className="form-group">
              <label className="label">Email Address</label>
              <input
                className="input"
                type="email"
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              />
              <p style={{
                fontSize: '12px',
                color: 'var(--muted-foreground)',
                marginTop: '4px',
              }}>
                Email cannot be changed here
              </p>
            </div>

            {profileMsg && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                backgroundColor: profileMsg.includes('✅')
                  ? 'rgba(34,197,94,0.1)'
                  : 'rgba(239,68,68,0.1)',
                color: profileMsg.includes('✅')
                  ? 'var(--success)'
                  : 'var(--destructive)',
                fontSize: '13px',
                marginBottom: '16px',
              }}>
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
              ) : 'Save Profile'}
            </button>
          </form>
        </div>
      )}

      {/* ====================== */}
      {/* TAB 2 — SENDER EMAIL   */}
      {/* ====================== */}
      {activeTab === 'email' && (
        <div style={{ maxWidth: '520px' }}>

          {/* Already Connected Banner */}
          {emailConnected && (
            <div style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'rgba(34,197,94,0.1)',
              border: '1px solid rgba(34,197,94,0.2)',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}>
              <div>
                <p style={{
                  fontWeight: '600',
                  color: 'var(--success)',
                  fontSize: '14px',
                  margin: 0,
                }}>
                  ✅ Sender Email Connected
                </p>
                <p style={{
                  fontSize: '13px',
                  color: 'var(--muted-foreground)',
                  margin: '4px 0 0',
                }}>
                  {senderEmail}
                </p>
              </div>
              <button
                onClick={removeSenderEmail}
                className="btn-danger"
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                Remove
              </button>
            </div>
          )}

          <div className="card">
            <h3 style={{
              fontSize: '16px',
              fontWeight: '700',
              marginBottom: '8px',
              color: 'var(--foreground)',
            }}>
              Connect Sender Email
            </h3>
            <p style={{
              fontSize: '13px',
              color: 'var(--muted-foreground)',
              marginBottom: '20px',
              lineHeight: '1.5',
            }}>
              This is the email your outreach will be sent from.
              Set it once — never asked again unless you remove it.
            </p>

            {/* Method Selector */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
              marginBottom: '20px',
            }}>
              {[
                { id: 'gmail', label: '📬 Gmail', desc: 'Connect via OAuth' },
                { id: 'smtp', label: '⚙️ Custom SMTP', desc: 'Any email provider' },
              ].map((method) => (
                <button
                  key={method.id}
                  onClick={() => setEmailMethod(method.id)}
                  style={{
                    padding: '12px',
                    borderRadius: '8px',
                    border: emailMethod === method.id
                      ? '2px solid var(--primary)'
                      : '1px solid var(--border)',
                    backgroundColor: emailMethod === method.id
                      ? 'rgba(108,71,255,0.05)'
                      : 'var(--secondary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <p style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    margin: 0,
                  }}>
                    {method.label}
                  </p>
                  <p style={{
                    fontSize: '11px',
                    color: 'var(--muted-foreground)',
                    margin: '2px 0 0',
                  }}>
                    {method.desc}
                  </p>
                </button>
              ))}
            </div>

            {/* Gmail Method */}
            {emailMethod === 'gmail' && (
              <div>
                <div style={{
                  padding: '12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(108,71,255,0.05)',
                  border: '1px solid rgba(108,71,255,0.1)',
                  marginBottom: '16px',
                }}>
                  <p style={{
                    fontSize: '13px',
                    color: 'var(--muted-foreground)',
                    lineHeight: '1.6',
                    margin: 0,
                  }}>
                    🔐 Click below to connect your Gmail account.
                    You will be redirected to Google to approve
                    permission. <strong>Your password is never
                    shared with us.</strong>
                  </p>
                </div>
                <button
                  onClick={connectGmail}
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Connect Gmail Account
                </button>
              </div>
            )}

            {/* SMTP Method */}
            {emailMethod === 'smtp' && (
              <form onSubmit={saveEmailSettings}>
                <div className="form-group">
                  <label className="label">Sender Email Address</label>
                  <input
                    className="input"
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    placeholder="hello@youragency.com"
                    required
                  />
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 100px',
                  gap: '12px',
                }}>
                  <div className="form-group">
                    <label className="label">SMTP Host</label>
                    <input
                      className="input"
                      type="text"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.gmail.com"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="label">Port</label>
                    <input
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
                  <label className="label">SMTP Username</label>
                  <input
                    className="input"
                    type="text"
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="label">App Password</label>
                  <input
                    className="input"
                    type="password"
                    value={smtpPass}
                    onChange={(e) => setSmtpPass(e.target.value)}
                    placeholder="Your app password"
                    required
                  />
                  <p style={{
                    fontSize: '12px',
                    color: 'var(--muted-foreground)',
                    marginTop: '4px',
                  }}>
                    Use an App Password — not your real password.
                    For Gmail: Google Account → Security → App Passwords
                  </p>
                </div>

                {emailMsg && (
                  <div style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    backgroundColor: emailMsg.includes('✅')
                      ? 'rgba(34,197,94,0.1)'
                      : 'rgba(239,68,68,0.1)',
                    color: emailMsg.includes('✅')
                      ? 'var(--success)'
                      : 'var(--destructive)',
                    fontSize: '13px',
                    marginBottom: '16px',
                  }}>
                    {emailMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={emailSaving}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {emailSaving ? (
                    <>
                      <div className="spinner"
                        style={{ width: '14px', height: '14px' }} />
                      Connecting...
                    </>
                  ) : 'Save & Connect Email'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== */}
      {/* TAB 3 — PASSWORD     */}
      {/* ==================== */}
      {activeTab === 'password' && (
        <div className="card" style={{ maxWidth: '520px' }}>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '700',
            marginBottom: '20px',
            color: 'var(--foreground)',
          }}>
            Change Password
          </h3>

          <form onSubmit={changePassword}>
            <div className="form-group">
              <label className="label">New Password</label>
              <input
                className="input"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                required
              />
            </div>

            <div className="form-group">
              <label className="label">Confirm New Password</label>
              <input
                className="input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                required
              />
            </div>

            {passwordMsg && (
              <div style={{
                padding: '10px 14px',
                borderRadius: '8px',
                backgroundColor: passwordMsg.includes('✅')
                  ? 'rgba(34,197,94,0.1)'
                  : 'rgba(239,68,68,0.1)',
                color: passwordMsg.includes('✅')
                  ? 'var(--success)'
                  : 'var(--destructive)',
                fontSize: '13px',
                marginBottom: '16px',
              }}>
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
              ) : 'Update Password'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}