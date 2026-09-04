'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

export default function EmailsPage() {
    const { user, profile } = useAuth()
    const [mode, setMode] = useState('manual')
    const [portfolioLinks, setPortfolioLinks] = useState([])
    const [selectedLinks, setSelectedLinks] = useState([])

    // Manual mode state
    const [recipientEmail, setRecipientEmail] = useState('')
    const [businessName, setBusinessName] = useState('')
    const [niche, setNiche] = useState('')
    const [country, setCountry] = useState('')
    const [city, setCity] = useState('')

    // Bulk mode state
    const [bulkEmails, setBulkEmails] = useState('')
    const [dailyLimit, setDailyLimit] = useState(10)
    const [customLimit, setCustomLimit] = useState('')

    // Email content state
    const [emailType, setEmailType] = useState('ai')
    const [manualSubject, setManualSubject] = useState('')
    const [manualTemplate, setManualTemplate] = useState('')
    const [briefingWhy, setBriefingWhy] = useState('')
    const [briefingOffer, setBriefingOffer] = useState('')
    const [briefingInstructions, setBriefingInstructions] = useState('')
    const [mustInclude, setMustInclude] = useState('')
    const [mustNotInclude, setMustNotInclude] = useState('')

    // UI state
    const [sending, setSending] = useState(false)
    const [result, setResult] = useState(null)
    const [error, setError] = useState('')
    const [previewSubject, setPreviewSubject] = useState('')
    const [previewBody, setPreviewBody] = useState('')
    const [showPreview, setShowPreview] = useState(false)
    const [generating, setGenerating] = useState(false)

    // Bulk results
    const [bulkResults, setBulkResults] = useState(null)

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

    function toggleLink(linkId) {
        setSelectedLinks((prev) =>
            prev.includes(linkId)
                ? prev.filter((id) => id !== linkId)
                : [...prev, linkId]
        )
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

    // Generate preview
    async function generatePreview() {
        setGenerating(true)
        setError('')

        try {
            const response = await fetch('/api/writer/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    niche,
                    country,
                    city,
                    briefingWhy,
                    briefingOffer,
                    briefingInstructions,
                    mustInclude,
                    mustNotInclude,
                    portfolioSummary: getPortfolioSummary(),
                    senderName: profile?.full_name || 'Sarif',
                    agencyName: profile?.agency_name || 'ColdE',
                    emailType,
                    manualTemplate,
                    manualSubject,
                    businessName,
                    isPreview: true,
                }),
            })

            const data = await response.json()
            setPreviewSubject(data.subject || '')
            setPreviewBody(data.body || '')
            setShowPreview(true)
        } catch (err) {
            setError('Failed to generate preview.')
        }

        setGenerating(false)
    }

    // Send single manual email
    async function sendManualEmail() {
        if (!recipientEmail) {
            setError('Please enter a recipient email address')
            return
        }
        if (!niche && !briefingOffer) {
            setError('Please fill in at least the niche and offer')
            return
        }

        setSending(true)
        setError('')
        setResult(null)
        setBulkResults(null)

        try {
            const response = await fetch('/api/emails/manual', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    recipientEmail,
                    businessName,
                    niche,
                    country,
                    city,
                    emailType,
                    manualSubject,
                    manualTemplate,
                    briefingWhy,
                    briefingOffer,
                    briefingInstructions,
                    mustInclude,
                    mustNotInclude,
                    portfolioSummary: getPortfolioSummary(),
                    senderName: profile?.full_name || 'Sarif',
                    agencyName: profile?.agency_name || 'ColdE',
                }),
            })

            const data = await response.json()

            if (data.success) {
                setResult({
                    success: true,
                    message: `✅ Email sent to ${recipientEmail}`,
                    subject: data.subject,
                    body: data.body,
                })
                setPreviewSubject(data.subject)
                setPreviewBody(data.body)
                setShowPreview(true)
            } else {
                setError(data.error || 'Failed to send email')
            }
        } catch (err) {
            setError('Something went wrong. Try again.')
        }

        setSending(false)
    }

    // Send bulk emails
    async function sendBulkEmails() {
        const emailList = bulkEmails
            .split('\n')
            .map((e) => e.trim())
            .filter((e) => e.includes('@'))

        if (emailList.length === 0) {
            setError('Please enter at least one valid email address')
            return
        }

        setSending(true)
        setError('')
        setResult(null)
        setBulkResults(null)

        try {
            const response = await fetch('/api/emails/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    emails: emailList,
                    niche,
                    country,
                    city,
                    emailType,
                    manualSubject,
                    manualTemplate,
                    briefingWhy,
                    briefingOffer,
                    briefingInstructions,
                    mustInclude,
                    mustNotInclude,
                    portfolioSummary: getPortfolioSummary(),
                    senderName: profile?.full_name || 'Sarif',
                    agencyName: profile?.agency_name || 'ColdE',
                    dailyLimit: getFinalLimit(),
                }),
            })

            const data = await response.json()

            if (data.success) {
                setBulkResults(data)
            } else {
                setError(data.error || 'Bulk send failed')
            }
        } catch (err) {
            setError('Something went wrong. Try again.')
        }

        setSending(false)
    }

    const LIMIT_OPTIONS = [1, 10, 20, 30, 50, 60, 70, 100]

    return (
        <div className="animate-fade-in">

            {/* Page Header */}
            <div className="page-header">
                <h1 className="page-title">Send Emails</h1>
                <p className="page-subtitle">
                    Send single or bulk emails manually for testing
                    or direct outreach
                </p>
            </div>

            {/* Sender Email Warning */}
            {!profile?.sender_connected && (
                <div style={{
                    padding: '14px 18px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(245,158,11,0.1)',
                    border: '1px solid rgba(245,158,11,0.2)',
                    marginBottom: '24px',
                    fontSize: '14px',
                    color: 'var(--warning)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                }}>
                    ⚠️ You haven't connected a sender email yet.{' '}
                    <a
                        href="/dashboard/settings"
                        style={{
                            color: 'var(--primary)',
                            fontWeight: '600',
                            textDecoration: 'none',
                        }}
                    >
                        Go to Settings →
                    </a>
                </div>
            )}

            <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '24px',
                alignItems: 'start',
            }}
                className="email-grid"
            >

                {/* Left Column — Form */}
                <div>

                    {/* Mode Selector */}
                    <div style={{
                        display: 'flex',
                        gap: '4px',
                        marginBottom: '20px',
                        backgroundColor: 'var(--muted)',
                        padding: '4px',
                        borderRadius: '10px',
                    }}>
                        {[
                            { id: 'manual', label: '✉️ Single Email' },
                            { id: 'bulk', label: '📦 Bulk Emails' },
                        ].map((m) => (
                            <button
                                key={m.id}
                                onClick={() => {
                                    setMode(m.id)
                                    setResult(null)
                                    setBulkResults(null)
                                    setError('')
                                }}
                                style={{
                                    flex: 1,
                                    padding: '8px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    backgroundColor: mode === m.id
                                        ? 'var(--background)'
                                        : 'transparent',
                                    color: mode === m.id
                                        ? 'var(--foreground)'
                                        : 'var(--muted-foreground)',
                                    fontWeight: mode === m.id ? '600' : '400',
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease',
                                    boxShadow: mode === m.id
                                        ? '0 1px 4px rgba(0,0,0,0.1)'
                                        : 'none',
                                }}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>

                    {/* ======================== */}
                    {/* MANUAL MODE              */}
                    {/* ======================== */}
                    {mode === 'manual' && (
                        <div className="card">
                            <h3 style={{
                                fontSize: '15px',
                                fontWeight: '700',
                                marginBottom: '16px',
                                color: 'var(--foreground)',
                            }}>
                                Recipient Details
                            </h3>

                            <div className="form-group">
                                <label className="label">Recipient Email</label>
                                <input
                                    className="input"
                                    type="email"
                                    value={recipientEmail}
                                    onChange={(e) => setRecipientEmail(e.target.value)}
                                    placeholder="john@bakery.com"
                                />
                            </div>

                            <div className="form-group">
                                <label className="label">
                                    Business Name
                                    <span className="label-optional">(optional)</span>
                                </label>
                                <input
                                    className="input"
                                    type="text"
                                    value={businessName}
                                    onChange={(e) => setBusinessName(e.target.value)}
                                    placeholder="John's Bakery"
                                />
                            </div>

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: '12px',
                            }}>
                                <div className="form-group">
                                    <label className="label">Niche</label>
                                    <input
                                        className="input"
                                        type="text"
                                        value={niche}
                                        onChange={(e) => setNiche(e.target.value)}
                                        placeholder="Bakery"
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="label">Country</label>
                                    <input
                                        className="input"
                                        type="text"
                                        value={country}
                                        onChange={(e) => setCountry(e.target.value)}
                                        placeholder="UK"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="label">
                                    City
                                    <span className="label-optional">(optional)</span>
                                </label>
                                <input
                                    className="input"
                                    type="text"
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    placeholder="London"
                                />
                            </div>
                        </div>
                    )}

                    {/* ======================== */}
                    {/* BULK MODE                */}
                    {/* ======================== */}
                    {mode === 'bulk' && (
                        <div className="card">
                            <h3 style={{
                                fontSize: '15px',
                                fontWeight: '700',
                                marginBottom: '8px',
                                color: 'var(--foreground)',
                            }}>
                                Email List
                            </h3>
                            <p style={{
                                fontSize: '13px',
                                color: 'var(--muted-foreground)',
                                marginBottom: '16px',
                            }}>
                                Paste one email per line
                            </p>

                            <div className="form-group">
                                <textarea
                                    className="textarea"
                                    value={bulkEmails}
                                    onChange={(e) => setBulkEmails(e.target.value)}
                                    placeholder={
                                        `john@bakery.com\nsara@salon.com\nmike@gym.com`
                                    }
                                    rows={6}
                                />
                                <p style={{
                                    fontSize: '12px',
                                    color: 'var(--muted-foreground)',
                                    marginTop: '6px',
                                }}>
                                    {bulkEmails
                                        .split('\n')
                                        .filter((e) => e.includes('@')).length
                                    } valid emails detected
                                </p>
                            </div>

                            {/* Daily Limit */}
                            <div className="form-group">
                                <label className="label">
                                    Daily Send Limit
                                </label>
                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '6px',
                                    marginBottom: '8px',
                                }}>
                                    {LIMIT_OPTIONS.map((limit) => (
                                        <button
                                            key={limit}
                                            type="button"
                                            onClick={() => {
                                                setDailyLimit(limit)
                                                setCustomLimit('')
                                            }}
                                            style={{
                                                padding: '6px 12px',
                                                borderRadius: '8px',
                                                border: dailyLimit === limit && !customLimit
                                                    ? '2px solid var(--primary)'
                                                    : '1px solid var(--border)',
                                                backgroundColor:
                                                    dailyLimit === limit && !customLimit
                                                        ? 'rgba(108,71,255,0.1)'
                                                        : 'var(--secondary)',
                                                color: dailyLimit === limit && !customLimit
                                                    ? 'var(--primary)'
                                                    : 'var(--muted-foreground)',
                                                fontSize: '13px',
                                                fontWeight: '600',
                                                cursor: 'pointer',
                                                transition: 'all 0.15s ease',
                                            }}
                                        >
                                            {limit}
                                        </button>
                                    ))}
                                </div>
                                <input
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

                    {/* ======================== */}
                    {/* EMAIL CONTENT SETTINGS   */}
                    {/* ======================== */}
                    <div className="card" style={{ marginTop: '16px' }}>
                        <h3 style={{
                            fontSize: '15px',
                            fontWeight: '700',
                            marginBottom: '16px',
                            color: 'var(--foreground)',
                        }}>
                            Email Content
                        </h3>

                        {/* Email Type Toggle */}
                        <div style={{
                            display: 'flex',
                            gap: '4px',
                            marginBottom: '16px',
                            backgroundColor: 'var(--muted)',
                            padding: '4px',
                            borderRadius: '10px',
                        }}>
                            {[
                                { id: 'ai', label: '🤖 AI Custom' },
                                { id: 'manual', label: '✍️ My Template' },
                            ].map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setEmailType(t.id)}
                                    style={{
                                        flex: 1,
                                        padding: '7px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        backgroundColor: emailType === t.id
                                            ? 'var(--background)'
                                            : 'transparent',
                                        color: emailType === t.id
                                            ? 'var(--foreground)'
                                            : 'var(--muted-foreground)',
                                        fontWeight: emailType === t.id ? '600' : '400',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                        boxShadow: emailType === t.id
                                            ? '0 1px 4px rgba(0,0,0,0.1)'
                                            : 'none',
                                    }}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {/* AI Email Fields */}
                        {emailType === 'ai' && (
                            <>
                                <div className="form-group">
                                    <label className="label">
                                        Why contacting them?
                                    </label>
                                    <textarea
                                        className="textarea"
                                        value={briefingWhy}
                                        onChange={(e) => setBriefingWhy(e.target.value)}
                                        placeholder="They have no website and are losing customers..."
                                        rows={2}
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="label">
                                        What are you offering?
                                    </label>
                                    <textarea
                                        className="textarea"
                                        value={briefingOffer}
                                        onChange={(e) => setBriefingOffer(e.target.value)}
                                        placeholder="Professional website from $299, delivered in 5 days..."
                                        rows={2}
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="label">
                                        Special instructions
                                        <span className="label-optional">(optional)</span>
                                    </label>
                                    <textarea
                                        className="textarea"
                                        value={briefingInstructions}
                                        onChange={(e) =>
                                            setBriefingInstructions(e.target.value)}
                                        placeholder="Keep it short, be friendly..."
                                        rows={2}
                                    />
                                </div>

                                {/* Must Include / Must Not Include */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '12px',
                                }}>
                                    <div className="form-group">
                                        <label className="label" style={{
                                            color: 'var(--success)',
                                        }}>
                                            ✅ Must Include
                                            <span className="label-optional">(optional)</span>
                                        </label>
                                        <textarea
                                            className="textarea"
                                            value={mustInclude}
                                            onChange={(e) => setMustInclude(e.target.value)}
                                            placeholder="Always mention free mockup..."
                                            rows={3}
                                            style={{ borderColor: 'rgba(34,197,94,0.3)' }}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="label" style={{
                                            color: 'var(--destructive)',
                                        }}>
                                            ❌ Must NOT Include
                                            <span className="label-optional">(optional)</span>
                                        </label>
                                        <textarea
                                            className="textarea"
                                            value={mustNotInclude}
                                            onChange={(e) =>
                                                setMustNotInclude(e.target.value)}
                                            placeholder="Don't mention pricing..."
                                            rows={3}
                                            style={{ borderColor: 'rgba(239,68,68,0.3)' }}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Manual Template Fields */}
                        {emailType === 'manual' && (
                            <>
                                <div style={{
                                    padding: '10px 12px',
                                    borderRadius: '8px',
                                    backgroundColor: 'rgba(108,71,255,0.05)',
                                    border: '1px solid rgba(108,71,255,0.1)',
                                    marginBottom: '14px',
                                    fontSize: '12px',
                                    color: 'var(--muted-foreground)',
                                }}>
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
                                    <label className="label">Subject Line</label>
                                    <input
                                        className="input"
                                        type="text"
                                        value={manualSubject}
                                        onChange={(e) => setManualSubject(e.target.value)}
                                        placeholder="Quick question about {{business_name}}"
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="label">Email Body</label>
                                    <textarea
                                        className="textarea"
                                        value={manualTemplate}
                                        onChange={(e) => setManualTemplate(e.target.value)}
                                        placeholder="Hi there,&#10;&#10;I noticed your business doesn't have a website..."
                                        rows={7}
                                    />
                                </div>
                            </>
                        )}

                        {/* Portfolio Links */}
                        {portfolioLinks.length > 0 && (
                            <div style={{ marginTop: '12px' }}>
                                <label className="label">
                                    Portfolio Links to Include
                                </label>
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '8px',
                                }}>
                                    {portfolioLinks.map((link) => (
                                        <div
                                            key={link.id}
                                            onClick={() => toggleLink(link.id)}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '10px',
                                                padding: '10px 12px',
                                                borderRadius: '8px',
                                                border: selectedLinks.includes(link.id)
                                                    ? '1px solid var(--primary)'
                                                    : '1px solid var(--border)',
                                                backgroundColor:
                                                    selectedLinks.includes(link.id)
                                                        ? 'rgba(108,71,255,0.05)'
                                                        : 'var(--secondary)',
                                                cursor: 'pointer',
                                                transition: 'all 0.15s ease',
                                            }}
                                        >
                                            <div style={{
                                                width: '16px',
                                                height: '16px',
                                                borderRadius: '4px',
                                                border: selectedLinks.includes(link.id)
                                                    ? '2px solid var(--primary)'
                                                    : '2px solid var(--border)',
                                                backgroundColor:
                                                    selectedLinks.includes(link.id)
                                                        ? 'var(--primary)'
                                                        : 'transparent',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                                fontSize: '10px',
                                                color: 'white',
                                            }}>
                                                {selectedLinks.includes(link.id) && '✓'}
                                            </div>
                                            <div>
                                                <span className="badge badge-purple"
                                                    style={{ fontSize: '11px' }}>
                                                    {link.label}
                                                </span>
                                                <p style={{
                                                    fontSize: '12px',
                                                    color: 'var(--muted-foreground)',
                                                    margin: '2px 0 0',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                    maxWidth: '200px',
                                                }}>
                                                    {link.url}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div style={{
                            padding: '12px 16px',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(239,68,68,0.1)',
                            border: '1px solid rgba(239,68,68,0.2)',
                            color: 'var(--destructive)',
                            fontSize: '13px',
                            marginTop: '16px',
                        }}>
                            {error}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div style={{
                        display: 'flex',
                        gap: '10px',
                        marginTop: '16px',
                        flexWrap: 'wrap',
                    }}>
                        <button
                            onClick={generatePreview}
                            disabled={generating || sending}
                            className="btn-secondary"
                        >
                            {generating ? (
                                <>
                                    <div className="spinner"
                                        style={{ width: '14px', height: '14px' }} />
                                    Generating...
                                </>
                            ) : '👁️ Preview Email'}
                        </button>

                        <button
                            onClick={mode === 'manual'
                                ? sendManualEmail
                                : sendBulkEmails}
                            disabled={sending || generating}
                            className="btn-primary"
                        >
                            {sending ? (
                                <>
                                    <div className="spinner"
                                        style={{ width: '14px', height: '14px' }} />
                                    {mode === 'bulk'
                                        ? 'Sending...'
                                        : 'Sending...'}
                                </>
                            ) : mode === 'manual'
                                ? '📧 Send Email'
                                : `📦 Send to ${bulkEmails
                                    .split('\n')
                                    .filter((e) => e.includes('@')).length
                                } Emails`}
                        </button>
                    </div>
                </div>

                {/* Right Column — Preview + Results */}
                <div>

                    {/* Success Result */}
                    {result?.success && (
                        <div style={{
                            padding: '16px',
                            borderRadius: '12px',
                            backgroundColor: 'rgba(34,197,94,0.1)',
                            border: '1px solid rgba(34,197,94,0.2)',
                            marginBottom: '16px',
                        }}>
                            <p style={{
                                fontWeight: '700',
                                color: 'var(--success)',
                                margin: '0 0 4px',
                                fontSize: '14px',
                            }}>
                                {result.message}
                            </p>
                        </div>
                    )}

                    {/* Bulk Results */}
                    {bulkResults && (
                        <div className="card" style={{ marginBottom: '16px' }}>
                            <h3 style={{
                                fontSize: '15px',
                                fontWeight: '700',
                                marginBottom: '16px',
                                color: 'var(--foreground)',
                            }}>
                                📊 Bulk Send Results
                            </h3>

                            {/* Summary */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: '10px',
                                marginBottom: '16px',
                            }}>
                                {[
                                    {
                                        label: 'Sent',
                                        value: bulkResults.summary.sent,
                                        color: 'var(--success)',
                                    },
                                    {
                                        label: 'Failed',
                                        value: bulkResults.summary.failed,
                                        color: 'var(--destructive)',
                                    },
                                    {
                                        label: 'Skipped',
                                        value: bulkResults.summary.skipped,
                                        color: 'var(--warning)',
                                    },
                                ].map((s) => (
                                    <div
                                        key={s.label}
                                        className="card-sm"
                                        style={{ textAlign: 'center' }}
                                    >
                                        <p style={{
                                            fontSize: '22px',
                                            fontWeight: '700',
                                            color: s.color,
                                            margin: 0,
                                        }}>
                                            {s.value}
                                        </p>
                                        <p style={{
                                            fontSize: '12px',
                                            color: 'var(--muted-foreground)',
                                            margin: 0,
                                        }}>
                                            {s.label}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            {/* Results Table */}
                            <div className="table-container"
                                style={{ maxHeight: '300px', overflowY: 'auto' }}>
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Email</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bulkResults.results.map((r, i) => (
                                            <tr key={i}>
                                                <td style={{ fontSize: '13px' }}>
                                                    {r.email}
                                                </td>
                                                <td>
                                                    <span className={`badge ${r.status === 'sent'
                                                            ? 'badge-success'
                                                            : r.status === 'skipped'
                                                                ? 'badge-warning'
                                                                : 'badge-danger'
                                                        }`}>
                                                        {r.status === 'sent' && '✅ Sent'}
                                                        {r.status === 'failed' && '❌ Failed'}
                                                        {r.status === 'skipped' && '⏭️ Skipped'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Email Preview */}
                    {showPreview && (
                        <div className="card">
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginBottom: '16px',
                            }}>
                                <h3 style={{
                                    fontSize: '15px',
                                    fontWeight: '700',
                                    color: 'var(--foreground)',
                                    margin: 0,
                                }}>
                                    👁️ Email Preview
                                </h3>
                                <button
                                    onClick={() => setShowPreview(false)}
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

                            {/* Email Card */}
                            <div style={{
                                border: '1px solid var(--border)',
                                borderRadius: '10px',
                                overflow: 'hidden',
                            }}>
                                {/* Header */}
                                <div style={{
                                    padding: '12px 16px',
                                    backgroundColor: 'var(--muted)',
                                    borderBottom: '1px solid var(--border)',
                                }}>
                                    <p style={{
                                        fontSize: '12px',
                                        color: 'var(--muted-foreground)',
                                        margin: '0 0 4px',
                                    }}>
                                        From: {profile?.sender_email
                                            || 'your@email.com'}
                                    </p>
                                    <p style={{
                                        fontSize: '12px',
                                        color: 'var(--muted-foreground)',
                                        margin: '0 0 6px',
                                    }}>
                                        To: {recipientEmail || 'recipient@email.com'}
                                    </p>
                                    <p style={{
                                        fontSize: '14px',
                                        fontWeight: '600',
                                        color: 'var(--foreground)',
                                        margin: 0,
                                    }}>
                                        {previewSubject}
                                    </p>
                                </div>

                                {/* Body */}
                                <div style={{ padding: '16px' }}>
                                    <pre style={{
                                        fontFamily: 'inherit',
                                        fontSize: '13px',
                                        color: 'var(--foreground)',
                                        lineHeight: '1.7',
                                        whiteSpace: 'pre-wrap',
                                        margin: 0,
                                    }}>
                                        {previewBody}
                                    </pre>
                                </div>
                            </div>

                            {/* Copy Button */}
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(
                                        `Subject: ${previewSubject}\n\n${previewBody}`
                                    )
                                }}
                                className="btn-secondary"
                                style={{ marginTop: '12px', fontSize: '13px' }}
                            >
                                📋 Copy Email
                            </button>
                        </div>
                    )}

                    {/* Empty Preview State */}
                    {!showPreview && !bulkResults && !result && (
                        <div className="card" style={{
                            textAlign: 'center',
                            padding: '40px 24px',
                        }}>
                            <div style={{ fontSize: '40px', marginBottom: '12px' }}>
                                👁️
                            </div>
                            <p style={{
                                color: 'var(--muted-foreground)',
                                fontSize: '14px',
                                lineHeight: '1.6',
                            }}>
                                Fill in the details on the left and click
                                Preview Email to see what will be sent
                            </p>
                        </div>
                    )}
                </div>
            </div>

            <style jsx global>{`
        @media (max-width: 768px) {
          .email-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
        </div>
    )
}