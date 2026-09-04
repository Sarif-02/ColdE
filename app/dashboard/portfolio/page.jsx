'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

export default function PortfolioPage() {
    const { user } = useAuth()
    const [links, setLinks] = useState([])
    const [loading, setLoading] = useState(true)
    const [scanning, setScanning] = useState(null)
    const [showAddForm, setShowAddForm] = useState(false)
    const [deleteConfirm, setDeleteConfirm] = useState(null)

    // Add form state
    const [newUrl, setNewUrl] = useState('')
    const [newLabel, setNewLabel] = useState('Portfolio')
    const [newDescription, setNewDescription] = useState('')
    const [newHighlight, setNewHighlight] = useState('')
    const [adding, setAdding] = useState(false)
    const [addMsg, setAddMsg] = useState('')

    // Load links on mount
    useEffect(() => {
        if (user) loadLinks()
    }, [user])

    async function loadLinks() {
        const supabase = createClient()
        const { data } = await supabase
            .from('portfolio_links')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })

        setLinks(data || [])
        setLoading(false)
    }

    // Add new link
    async function handleAddLink(e) {
        e.preventDefault()
        setAdding(true)
        setAddMsg('')

        // Validate URL
        try {
            new URL(newUrl)
        } catch {
            setAddMsg('❌ Please enter a valid URL including https://')
            setAdding(false)
            return
        }

        const supabase = createClient()

        // Save link to database first
        const { data: link, error } = await supabase
            .from('portfolio_links')
            .insert({
                user_id: user.id,
                url: newUrl,
                label: newLabel,
                ai_summary: null,
                last_scanned: null,
            })
            .select()
            .single()

        if (error) {
            setAddMsg('❌ Failed to add link. Try again.')
            setAdding(false)
            return
        }

        // Now scan it with AI
        setAddMsg('🔍 Scanning link with AI...')
        await scanLink(link.id, newUrl, newDescription, newHighlight)

        setAdding(false)
        setShowAddForm(false)
        setNewUrl('')
        setNewLabel('Portfolio')
        setNewDescription('')
        setNewHighlight('')
        setAddMsg('')
        loadLinks()
    }

    // Scan a link with AI to get summary
    async function scanLink(linkId, url, description = '', highlight = '') {
        setScanning(linkId)

        try {
            const response = await fetch('/api/portfolio/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ linkId, url, description, highlight }),
            })

            if (!response.ok) throw new Error('Scan failed')

            await loadLinks()
        } catch (err) {
            console.error('Scan error:', err)
        }

        setScanning(null)
    }

    // Delete a link
    async function deleteLink(linkId) {
        const supabase = createClient()
        await supabase
            .from('portfolio_links')
            .delete()
            .eq('id', linkId)
            .eq('user_id', user.id)

        setDeleteConfirm(null)
        loadLinks()
    }

    const labelOptions = [
        'Portfolio',
        'Product',
        'Case Study',
        'Pricing Page',
        'Landing Page',
        'Other',
    ]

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
                    <h1 className="page-title">Portfolio Links</h1>
                    <p className="page-subtitle">
                        Add your links so AI can reference them
                        in every email it writes
                    </p>
                </div>
                <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="btn-primary"
                >
                    {showAddForm ? '✕ Cancel' : '+ Add Link'}
                </button>
            </div>

            {/* Add Link Form */}
            {showAddForm && (
                <div className="card" style={{ marginBottom: '24px' }}>
                    <h3 style={{
                        fontSize: '16px',
                        fontWeight: '700',
                        marginBottom: '20px',
                        color: 'var(--foreground)',
                    }}>
                        Add New Link
                    </h3>

                    <form onSubmit={handleAddLink}>

                        {/* URL */}
                        <div className="form-group">
                            <label className="label">URL</label>
                            <input
                                className="input"
                                type="text"
                                value={newUrl}
                                onChange={(e) => setNewUrl(e.target.value)}
                                placeholder="https://yourportfolio.com"
                                required
                            />
                        </div>

                        {/* Label */}
                        <div className="form-group">
                            <label className="label">What is this link?</label>
                            <div style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '8px',
                            }}>
                                {labelOptions.map((opt) => (
                                    <button
                                        key={opt}
                                        type="button"
                                        onClick={() => setNewLabel(opt)}
                                        style={{
                                            padding: '6px 14px',
                                            borderRadius: '999px',
                                            border: newLabel === opt
                                                ? '2px solid var(--primary)'
                                                : '1px solid var(--border)',
                                            backgroundColor: newLabel === opt
                                                ? 'rgba(108,71,255,0.1)'
                                                : 'var(--secondary)',
                                            color: newLabel === opt
                                                ? 'var(--primary)'
                                                : 'var(--muted-foreground)',
                                            fontSize: '13px',
                                            fontWeight: newLabel === opt ? '600' : '400',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s ease',
                                        }}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* What you do */}
                        <div className="form-group">
                            <label className="label">
                                What is your main service?
                                <span className="label-optional">(optional but recommended)</span>
                            </label>
                            <input
                                className="input"
                                type="text"
                                value={newDescription}
                                onChange={(e) => setNewDescription(e.target.value)}
                                placeholder="e.g. Web design for small businesses starting from $299"
                            />
                        </div>

                        {/* Highlight project */}
                        <div className="form-group">
                            <label className="label">
                                Any specific project to highlight?
                                <span className="label-optional">(optional)</span>
                            </label>
                            <input
                                className="input"
                                type="text"
                                value={newHighlight}
                                onChange={(e) => setNewHighlight(e.target.value)}
                                placeholder="e.g. Dentora dental clinic website"
                            />
                        </div>

                        {addMsg && (
                            <div style={{
                                padding: '10px 14px',
                                borderRadius: '8px',
                                backgroundColor: addMsg.includes('❌')
                                    ? 'rgba(239,68,68,0.1)'
                                    : 'rgba(108,71,255,0.1)',
                                color: addMsg.includes('❌')
                                    ? 'var(--destructive)'
                                    : 'var(--primary)',
                                fontSize: '13px',
                                marginBottom: '16px',
                            }}>
                                {addMsg}
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={adding}
                            >
                                {adding ? (
                                    <>
                                        <div className="spinner"
                                            style={{ width: '14px', height: '14px' }} />
                                        Adding & Scanning...
                                    </>
                                ) : '+ Add & Scan Link'}
                            </button>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => setShowAddForm(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Links List */}
            {loading ? (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns:
                        'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '16px',
                }}>
                    {[1, 2].map((i) => (
                        <div key={i} className="card animate-pulse">
                            <div style={{
                                height: '16px',
                                backgroundColor: 'var(--muted)',
                                borderRadius: '4px',
                                marginBottom: '12px',
                                width: '60%',
                            }} />
                            <div style={{
                                height: '12px',
                                backgroundColor: 'var(--muted)',
                                borderRadius: '4px',
                                width: '40%',
                            }} />
                        </div>
                    ))}
                </div>
            ) : links.length === 0 ? (
                // Empty State
                <div className="card" style={{ textAlign: 'center', padding: '48px' }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔗</div>
                    <h3 style={{
                        fontSize: '18px',
                        fontWeight: '700',
                        color: 'var(--foreground)',
                        marginBottom: '8px',
                    }}>
                        No links added yet
                    </h3>
                    <p style={{
                        color: 'var(--muted-foreground)',
                        fontSize: '14px',
                        marginBottom: '24px',
                        maxWidth: '400px',
                        margin: '0 auto 24px',
                        lineHeight: '1.6',
                    }}>
                        Add your portfolio or product links so AI can read
                        them and write better personalized emails that
                        mention your actual work
                    </p>
                    <button
                        onClick={() => setShowAddForm(true)}
                        className="btn-primary"
                    >
                        + Add Your First Link
                    </button>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns:
                        'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: '16px',
                }}>
                    {links.map((link) => (
                        <div key={link.id} className="card">

                            {/* Link Header */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                marginBottom: '12px',
                                gap: '8px',
                            }}>
                                <div style={{ flex: 1, overflow: 'hidden' }}>
                                    <span className="badge badge-purple"
                                        style={{ marginBottom: '8px' }}>
                                        {link.label}
                                    </span>
                                    <p style={{
                                        fontSize: '13px',
                                        color: 'var(--primary)',
                                        fontWeight: '500',
                                        margin: 0,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                    }}>
                                        🌐 {link.url}
                                    </p>
                                </div>
                            </div>

                            {/* AI Summary */}
                            <div style={{
                                padding: '10px',
                                borderRadius: '8px',
                                backgroundColor: 'var(--muted)',
                                marginBottom: '16px',
                                minHeight: '60px',
                            }}>
                                {scanning === link.id ? (
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        color: 'var(--muted-foreground)',
                                        fontSize: '13px',
                                    }}>
                                        <div className="spinner"
                                            style={{ width: '14px', height: '14px' }} />
                                        AI is reading your link...
                                    </div>
                                ) : link.ai_summary ? (
                                    <p style={{
                                        fontSize: '12px',
                                        color: 'var(--muted-foreground)',
                                        lineHeight: '1.6',
                                        margin: 0,
                                    }}>
                                        🤖 {link.ai_summary}
                                    </p>
                                ) : (
                                    <p style={{
                                        fontSize: '12px',
                                        color: 'var(--muted-foreground)',
                                        margin: 0,
                                    }}>
                                        Not scanned yet
                                    </p>
                                )}
                            </div>

                            {/* Last Scanned */}
                            {link.last_scanned && (
                                <p style={{
                                    fontSize: '11px',
                                    color: 'var(--muted-foreground)',
                                    marginBottom: '12px',
                                }}>
                                    Last scanned:{' '}
                                    {new Date(link.last_scanned).toLocaleDateString()}
                                </p>
                            )}

                            {/* Actions */}
                            <div style={{
                                display: 'flex',
                                gap: '8px',
                                flexWrap: 'wrap',
                            }}>
                                <button
                                    onClick={() => scanLink(link.id, link.url)}
                                    disabled={scanning === link.id}
                                    className="btn-secondary"
                                    style={{ fontSize: '12px', padding: '6px 12px' }}
                                >
                                    🔄 Rescan
                                </button>
                                <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-secondary"
                                    style={{ fontSize: '12px', padding: '6px 12px' }}
                                >
                                    🔗 Open
                                </a>

                                {/* Delete */}
                                {deleteConfirm === link.id ? (
                                    <>
                                        <button
                                            onClick={() => deleteLink(link.id)}
                                            className="btn-danger"
                                            style={{ fontSize: '12px', padding: '6px 12px' }}
                                        >
                                            Confirm Delete
                                        </button>
                                        <button
                                            onClick={() => setDeleteConfirm(null)}
                                            className="btn-secondary"
                                            style={{ fontSize: '12px', padding: '6px 12px' }}
                                        >
                                            Cancel
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        onClick={() => setDeleteConfirm(link.id)}
                                        className="btn-danger"
                                        style={{ fontSize: '12px', padding: '6px 12px' }}
                                    >
                                        🗑️ Delete
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}