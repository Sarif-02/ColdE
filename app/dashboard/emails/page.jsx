'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

const Icons = {
  Send: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Eye: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Copy: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  ),
  Bot: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <circle cx="12" cy="5" r="2" />
      <path d="M12 7v4" />
      <line x1="8" y1="16" x2="8" y2="16" />
      <line x1="16" y1="16" x2="16" y2="16" />
    </svg>
  ),
  Edit: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Warning: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  Link: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Settings: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
}

const LIMIT_OPTIONS = [1, 10, 20, 30, 50, 70, 100]

export default function EmailsPage() {
  const { user, profile } = useAuth()
  const [mode, setMode] = useState('manual')
  const [portfolioLinks, setPortfolioLinks] = useState([])
  const [selectedLinks, setSelectedLinks] = useState([])

  // Recipient
  const [recipientEmail, setRecipientEmail] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [niche, setNiche] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')

  // Bulk
  const [bulkEmails, setBulkEmails] = useState('')
  const [dailyLimit, setDailyLimit] = useState(10)
  const [customLimit, setCustomLimit] = useState('')

  // Content
  const [emailType, setEmailType] = useState('ai')
  const [manualSubject, setManualSubject] = useState('')
  const [manualTemplate, setManualTemplate] = useState('')
  const [briefingWhy, setBriefingWhy] = useState('')
  const [briefingOffer, setBriefingOffer] = useState('')
  const [briefingInstructions, setBriefingInstructions] = useState('')
  const [mustInclude, setMustInclude] = useState('')
  const [mustNotInclude, setMustNotInclude] = useState('')

  // UI
  const [sending, setSending] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState(null)
  const [bulkResults, setBulkResults] = useState(null)
  const [error, setError] = useState('')
  const [previewSubject, setPreviewSubject] = useState('')
  const [previewBody, setPreviewBody] = useState('')
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => {
    if (user) loadPortfolioLinks()
  }, [user])

  async function loadPortfolioLinks() {
    const supabase = createClient()
    const { data } = await supabase
      .from('portfolio_links')
      .select('*')
      .eq('user_id', user.id)
    setPortfolioLinks(data || [])
    setSelectedLinks((data || []).map((l) => l.id))
  }

  function getPortfolioSummary() {
    return portfolioLinks
      .filter((l) => selectedLinks.includes(l.id))
      .map((l) => l.ai_summary)
      .filter(Boolean)
      .join('\n')
  }

  function getFinalLimit() {
    if (customLimit && parseInt(customLimit) > 0) {
      return Math.min(parseInt(customLimit), 150)
    }
    return dailyLimit
  }

  function toggleLink(id) {
    setSelectedLinks((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : [...prev, id]
    )
  }

  async function generatePreview() {
    setGenerating(true)
    setError('')
    try {
      const res = await fetch('/api/writer/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche, country, city,
          briefingWhy, briefingOffer, briefingInstructions,
          mustInclude, mustNotInclude,
          portfolioSummary: getPortfolioSummary(),
          senderName: profile?.full_name || 'Sarif',
          agencyName: profile?.agency_name || 'ColdE',
          emailType, manualTemplate, manualSubject,
          businessName, isPreview: true,
        }),
      })
      const data = await res.json()
      if (!res.ok || data.error) throw new Error('Preview unavailable')
      setPreviewSubject(data.subject || '')
      setPreviewBody(data.body || '')
      setShowPreview(true)
    } catch {
      setError('Failed to generate preview.')
    }
    setGenerating(false)
  }

  async function sendManualEmail() {
    if (!recipientEmail) {
      setError('Please enter a recipient email')
      return
    }
    setSending(true)
    setError('')
    setResult(null)
    setBulkResults(null)
    try {
      const res = await fetch('/api/emails/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail, businessName, niche,
          country, city, emailType,
          manualSubject, manualTemplate,
          briefingWhy, briefingOffer, briefingInstructions,
          mustInclude, mustNotInclude,
          portfolioSummary: getPortfolioSummary(),
          senderName: profile?.full_name || 'Sarif',
          agencyName: profile?.agency_name || 'ColdE',
        }),
      })
      const data = await res.json()
      if (data.success) {
        setResult({ success: true, message: `Email sent to ${recipientEmail}` })
        setPreviewSubject(data.subject)
        setPreviewBody(data.body)
        setShowPreview(true)
      } else {
        setError(data.error || 'Failed to send')
      }
    } catch {
      setError('Something went wrong.')
    }
    setSending(false)
  }

  async function sendBulkEmails() {
    const emailList = bulkEmails
      .split('\n')
      .map((e) => e.trim())
      .filter((e) => e.includes('@'))
    if (emailList.length === 0) {
      setError('Please enter at least one valid email')
      return
    }
    setSending(true)
    setError('')
    setResult(null)
    setBulkResults(null)
    try {
      const res = await fetch('/api/emails/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emails: emailList,
          niche, country, city, emailType,
          manualSubject, manualTemplate,
          briefingWhy, briefingOffer, briefingInstructions,
          mustInclude, mustNotInclude,
          portfolioSummary: getPortfolioSummary(),
          senderName: profile?.full_name || 'Sarif',
          agencyName: profile?.agency_name || 'ColdE',
          dailyLimit: getFinalLimit(),
        }),
      })
      const data = await res.json()
      if (data.success) setBulkResults(data)
      else setError(data.error || 'Bulk send failed')
    } catch {
      setError('Something went wrong.')
    }
    setSending(false)
  }

  const bulkEmailCount = bulkEmails
    .split('\n')
    .filter((e) => e.includes('@')).length

  return (
    <div className="workspace-view">

      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">Send emails</h1>
        <p className="page-subtitle">
          Send single or bulk emails for testing or direct outreach
        </p>
      </div>

      {/* Sender Warning */}
      {!profile?.sender_connected && (
        <div className="alert alert-warning"
          style={{ marginBottom: 'var(--space-200)' }}>
          <Icons.Warning />
          <span>
            No sender email connected.{' '}
            <a href="/dashboard/settings" style={{
              color: 'var(--primary)',
              fontWeight: '600',
              textDecoration: 'none',
            }}>
              Go to Settings →
            </a>
          </span>
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 'var(--space-200)',
        alignItems: 'start',
      }}
        className="email-send-grid"
      >

        {/* LEFT — Form */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-100)',
        }}>

          {/* Mode Toggle */}
          <div style={{
            display: 'flex',
            background: 'var(--card)',
            border: '1px solid var(--card-border)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-50)',
            gap: 'var(--space-50)',
          }}>
            {[
              { id: 'manual', label: 'Single email', icon: Icons.Send },
              { id: 'bulk', label: 'Bulk emails', icon: Icons.Edit },
            ].map((m) => (
              <button
                key={m.id}
                aria-pressed={mode === m.id}
                onClick={() => {
                  setMode(m.id)
                  setResult(null)
                  setBulkResults(null)
                  setError('')
                }}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'var(--space-50)',
                  padding: 'var(--space-75)',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none',
                  background: mode === m.id
                    ? 'var(--background)'
                    : 'transparent',
                  color: mode === m.id
                    ? 'var(--foreground)'
                    : 'var(--muted-foreground)',
                  fontWeight: mode === m.id ? '600' : '500',
                  fontSize: 'var(--text-sm)',
                  cursor: 'pointer',
                  transition: 'transform var(--motion-position) var(--ease-out)',
                  boxShadow: mode === m.id
                    ? '0 1px 3px rgba(0,0,0,0.1)'
                    : 'none',
                }}
              >
                <m.icon />
                {m.label}
              </button>
            ))}
          </div>

          {/* Single Email Form */}
          {mode === 'manual' && (
            <div className="card">
              <h3 className="section-title"
                style={{ marginBottom: 'var(--space-100)' }}>
                Recipient details
              </h3>

              <div className="form-group">
                <label htmlFor="recipientEmail" className="label">Recipient email</label>
                <input id="recipientEmail"
                  className="input"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="john@bakery.com"
                />
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 'var(--space-75)',
              }}>
                <div className="form-group">
                  <label htmlFor="businessName" className="label">
                    Business name
                    <span className="label-optional">optional</span>
                  </label>
                  <input id="businessName"
                    className="input"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="John's Bakery"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="niche" className="label">Niche</label>
                  <input id="niche"
                    className="input"
                    type="text"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    placeholder="Bakery"
                  />
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 'var(--space-75)',
              }}>
                <div className="form-group">
                  <label htmlFor="country" className="label">Country</label>
                  <input id="country"
                    className="input"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="United Kingdom"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="city" className="label">
                    City
                    <span className="label-optional">optional</span>
                  </label>
                  <input id="city"
                    className="input"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="London"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Bulk Email Form */}
          {mode === 'bulk' && (
            <div className="card">
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-100)',
              }}>
                <h3 className="section-title">Email list</h3>
                {bulkEmailCount > 0 && (
                  <span className="badge badge-cyan">
                    {bulkEmailCount} valid
                  </span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="bulkEmails" className="label">
                  One email per line
                </label>
                <textarea id="bulkEmails"
                  className="textarea"
                  value={bulkEmails}
                  onChange={(e) => setBulkEmails(e.target.value)}
                  placeholder={`john@bakery.com\nsara@salon.com\nmike@gym.com`}
                  rows={5}
                />
              </div>

              <div className="form-group">
                <label htmlFor="customLimit" className="label">Daily limit</label>
                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--space-50)',
                  marginBottom: 'var(--space-75)',
                }}>
                  {LIMIT_OPTIONS.map((limit) => (
                    <button
                      key={limit}
                      type="button"
                      aria-pressed={dailyLimit === limit && !customLimit}
                    onClick={() => {
                        setDailyLimit(limit)
                        setCustomLimit('')
                      }}
                      className={`pill ${dailyLimit === limit && !customLimit
                        ? 'active'
                        : ''
                        }`}
                    >
                      {limit}
                    </button>
                  ))}
                </div>
                <input id="customLimit"
                  className="input"
                  type="number"
                  value={customLimit}
                  onChange={(e) => {
                    setCustomLimit(e.target.value)
                    setDailyLimit(0)
                  }}
                  placeholder="Custom limit (max 150)"
                  min="1"
                  max="150"
                />
              </div>
            </div>
          )}

          {/* Email Content */}
          <div className="card">
            <h3 className="section-title"
              style={{ marginBottom: 'var(--space-100)' }}>
              Email content
            </h3>

            {/* Type Toggle */}
            <div style={{
              display: 'flex',
              background: 'var(--background)',
              border: '1px solid var(--card-border)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-25)',
              gap: 'var(--space-25)',
              marginBottom: 'var(--space-200)',
            }}>
              {[
                { id: 'ai', label: 'AI custom', icon: Icons.Bot },
                { id: 'manual', label: 'My template', icon: Icons.Edit },
              ].map((t) => (
                <button
                  key={t.id}
                  aria-pressed={emailType === t.id}
                    onClick={() => setEmailType(t.id)}
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 'var(--space-50)',
                    padding: 'var(--space-75)',
                    borderRadius: 'var(--radius-sm)',
                    border: 'none',
                    background: emailType === t.id
                      ? 'var(--card)'
                      : 'transparent',
                    color: emailType === t.id
                      ? 'var(--foreground)'
                      : 'var(--muted-foreground)',
                    fontWeight: emailType === t.id ? '600' : '500',
                    fontSize: 'var(--text-sm)',
                    cursor: 'pointer',
                    transition: 'transform var(--motion-position) var(--ease-out)',
                    boxShadow: emailType === t.id
                      ? '0 1px 3px rgba(0,0,0,0.08)'
                      : 'none',
                  }}
                >
                  <t.icon />
                  {t.label}
                </button>
              ))}
            </div>

            {/* AI Fields */}
            {emailType === 'ai' && (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-100)',
              }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="briefingWhy" className="label">
                    Why are you contacting them?
                  </label>
                  <textarea id="briefingWhy"
                    className="textarea"
                    value={briefingWhy}
                    onChange={(e) => setBriefingWhy(e.target.value)}
                    placeholder="They have no website and are losing customers..."
                    rows={2}
                    style={{ minHeight: '70px' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="briefingOffer" className="label">What are you offering?</label>
                  <textarea id="briefingOffer"
                    className="textarea"
                    value={briefingOffer}
                    onChange={(e) => setBriefingOffer(e.target.value)}
                    placeholder="Professional website from $299, delivered in 5 days..."
                    rows={2}
                    style={{ minHeight: '70px' }}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label htmlFor="briefingInstructions" className="label">
                    Special instructions
                    <span className="label-optional">optional</span>
                  </label>
                  <textarea id="briefingInstructions"
                    className="textarea"
                    value={briefingInstructions}
                    onChange={(e) =>
                      setBriefingInstructions(e.target.value)}
                    placeholder="Keep it short, be friendly..."
                    rows={2}
                    style={{ minHeight: '60px' }}
                  />
                </div>

                {/* Must Include / Must Not Include */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 'var(--space-75)',
                }}
                  className="must-grid"
                >
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="mustInclude" className="label" style={{
                      color: 'var(--success)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-50)',
                    }}>
                      <Icons.Check />
                      Must include
                      <span className="label-optional">optional</span>
                    </label>
                    <textarea id="mustInclude"
                      className="textarea"
                      value={mustInclude}
                      onChange={(e) => setMustInclude(e.target.value)}
                      placeholder="Always mention free mockup..."
                      rows={3}
                      style={{
                        minHeight: '80px',
                        borderColor: 'var(--success-soft)',
                      }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label htmlFor="mustNotInclude" className="label" style={{
                      color: 'var(--destructive)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-50)',
                    }}>
                      <Icons.X />
                      Must not include
                      <span className="label-optional">optional</span>
                    </label>
                    <textarea id="mustNotInclude"
                      className="textarea"
                      value={mustNotInclude}
                      onChange={(e) => setMustNotInclude(e.target.value)}
                      placeholder="Don't mention pricing..."
                      rows={3}
                      style={{
                        minHeight: '80px',
                        borderColor: 'var(--danger-soft)',
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Manual Template */}
            {emailType === 'manual' && (
              <div>
                <div className="alert alert-info"
                  style={{ marginBottom: 'var(--space-100)', fontSize: 'var(--text-sm)' }}>
                  Variables:{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{business_name}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{city}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{niche}}'}
                  </code>
                </div>

                <div className="form-group">
                  <label htmlFor="manualSubject" className="label">Subject line</label>
                  <input id="manualSubject"
                    className="input"
                    type="text"
                    value={manualSubject}
                    onChange={(e) => setManualSubject(e.target.value)}
                    placeholder="Quick question about {{business_name}}"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="manualTemplate" className="label">Email body</label>
                  <textarea id="manualTemplate"
                    className="textarea"
                    value={manualTemplate}
                    onChange={(e) => setManualTemplate(e.target.value)}
                    placeholder={`Hi there,\n\nI noticed your business doesn't have a website yet...`}
                    rows={7}
                  />
                </div>
              </div>
            )}

            {/* Portfolio Links */}
            {portfolioLinks.length > 0 && (
              <div style={{ marginTop: 'var(--space-100)' }}>
                <label className="label" style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-50)',
                  marginBottom: 'var(--space-75)',
                }}>
                  <Icons.Link />
                  Portfolio links to include
                </label>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-50)',
                }}>
                  {portfolioLinks.map((link) => (
                    <button type="button" aria-pressed={selectedLinks.includes(link.id)}
                      key={link.id}
                      onClick={() => toggleLink(link.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-75)',
                        padding: 'var(--space-75) var(--space-100)',
                        borderRadius: 'var(--radius-sm)',
                        border: selectedLinks.includes(link.id)
                          ? '1px solid var(--accent-soft)'
                          : '1px solid var(--card-border)',
                        background: selectedLinks.includes(link.id)
                          ? 'var(--accent-soft)'
                          : 'var(--background)',
                        cursor: 'pointer',
                        transition: 'transform var(--motion-position) var(--ease-out)',
                      }}
                    >
                      <div style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '4px',
                        border: selectedLinks.includes(link.id)
                          ? '2px solid var(--primary)'
                          : '2px solid var(--card-border)',
                        background: selectedLinks.includes(link.id)
                          ? 'var(--primary)'
                          : 'transparent',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--on-accent)',
                        fontSize: 'var(--text-xs)',
                      }}>
                        {selectedLinks.includes(link.id) && '✓'}
                      </div>
                      <div style={{ flex: 1, overflow: 'hidden' }}>
                        <span className="badge badge-purple"
                          style={{ fontSize: 'var(--text-xs)' }}>
                          {link.label}
                        </span>
                        <p style={{
                          fontSize: 'var(--text-xs)',
                          color: 'var(--muted-foreground)',
                          margin: 'var(--space-25) 0 0',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                          {link.url}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div role="alert" className="alert alert-danger">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 'var(--space-75)' }}>
            <button
              onClick={generatePreview}
              disabled={generating || sending}
              className="btn-secondary"
              style={{ flex: 1, justifyContent: 'center' }}
            >
              {generating ? (
                <>
                  <div className="spinner"
                    style={{ width: '14px', height: '14px' }} />
                  Generating...
                </>
              ) : (
                <><Icons.Eye /> Preview</>
              )}
            </button>

            <button
              onClick={mode === 'manual'
                ? sendManualEmail
                : sendBulkEmails}
              disabled={sending || generating}
              className="btn-primary"
              style={{ flex: 1, justifyContent: 'center' }}
            >
              {sending ? (
                <>
                  <div className="spinner"
                    style={{ width: '14px', height: '14px' }} />
                  Sending...
                </>
              ) : mode === 'manual' ? (
                <><Icons.Send /> Send email</>
              ) : (
                <><Icons.Send /> Send to {bulkEmailCount}</>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT — Preview */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-100)',
        }}>

          {/* Success */}
          {result?.success && (
            <div className="alert alert-success">
              <Icons.Check />
              {result.message}
            </div>
          )}

          {/* Bulk Results */}
          {bulkResults && (
            <div className="card">
              <h3 className="section-title"
                style={{ marginBottom: 'var(--space-100)' }}>
                Bulk send results
              </h3>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 'var(--space-75)',
                marginBottom: 'var(--space-200)',
              }}>
                {[
                  {
                    label: 'Sent',
                    value: bulkResults.summary.sent,
                    color: 'var(--success)',
                    bg: 'var(--icon-bg-success)',
                  },
                  {
                    label: 'Failed',
                    value: bulkResults.summary.failed,
                    color: 'var(--destructive)',
                    bg: 'var(--icon-bg-danger)',
                  },
                  {
                    label: 'Skipped',
                    value: bulkResults.summary.skipped,
                    color: 'var(--warning)',
                    bg: 'var(--icon-bg-warning)',
                  },
                ].map((s) => (
                  <div key={s.label} className="card-sm"
                    style={{ textAlign: 'center' }}>
                    <p style={{
                      fontSize: 'var(--text-xl)',
                      fontWeight: '700',
                      color: s.color,
                      margin: 0,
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
                ))}
              </div>

              <div style={{
                maxHeight: '200px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-50)',
              }}>
                {bulkResults.results.map((r, i) => (
                  <div key={i} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 'var(--space-75) var(--space-75)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--background)',
                    fontSize: 'var(--text-sm)',
                  }}>
                    <span style={{
                      color: 'var(--muted-foreground)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      flex: 1,
                      marginRight: 'var(--space-75)',
                    }}>
                      {r.email}
                    </span>
                    <span className={`badge ${
                      r.status === 'sent'
                        ? 'badge-success'
                        : r.status === 'skipped'
                          ? 'badge-warning'
                          : 'badge-danger'
                    }`}>
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Email Preview */}
          {showPreview ? (
            <div className="card">
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-100)',
              }}>
                <h3 className="section-title">Email preview</h3>
                <button aria-label="Close"
                  onClick={() => setShowPreview(false)}
                  className="btn-icon"
                >
                  <Icons.X />
                </button>
              </div>

              {/* Email Shell */}
              <div style={{
                border: '1px solid var(--card-border)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
              }}>
                <div style={{
                  padding: 'var(--space-100) var(--space-200)',
                  background: 'var(--background)',
                  borderBottom: '1px solid var(--card-border)',
                }}>
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    margin: '0 0 var(--space-25)',
                  }}>
                    From: {profile?.sender_email
                      || 'your@email.com'}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--muted-foreground)',
                    margin: '0 0 var(--space-50)',
                  }}>
                    To: {recipientEmail || 'recipient@email.com'}
                  </p>
                  <p style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: '600',
                    color: 'var(--foreground)',
                    margin: 0,
                  }}>
                    {previewSubject}
                  </p>
                </div>
                <div style={{ padding: 'var(--space-200)' }}>
                  <pre style={{
                    fontFamily: 'inherit',
                    fontSize: 'var(--text-sm)',
                    color: 'var(--foreground)',
                    lineHeight: '1.7',
                    whiteSpace: 'pre-wrap',
                    margin: 0,
                    maxHeight: '300px',
                    overflowY: 'auto',
                  }}>
                    {previewBody}
                  </pre>
                </div>
              </div>

              <button
                onClick={() => navigator.clipboard.writeText(
                  `Subject: ${previewSubject}\n\n${previewBody}`
                )}
                className="btn-secondary"
                style={{ marginTop: 'var(--space-75)', fontSize: 'var(--text-sm)' }}
              >
                <Icons.Copy />
                Copy email
              </button>
            </div>
          ) : !bulkResults && !result && (
            <div className="card">
              <div className="empty-state" style={{ padding: 'var(--space-400)' }}>

                <p className="empty-title">Email preview</p>
                <p className="empty-desc">
                  Fill in the details and click Preview
                  to see exactly what will be sent
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 900px) {
          .email-send-grid {
            grid-template-columns: 1fr !important;
          }
          .must-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  )
}