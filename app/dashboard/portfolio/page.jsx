'use client'
import { useCallback, useState } from 'react'
import { useWorkspaceLoad } from '@/hooks/useWorkspaceLoad'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'

const Icons = {
    Plus: () => (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
    ),
    Link: () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
    ),
    Refresh: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
        </svg>
    ),
    ExternalLink: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
    ),
    Trash: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
    ),
    Bot: () => (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <rect x="3" y="11" width="18" height="10" rx="2" />
            <circle cx="12" cy="5" r="2" />
            <path d="M12 7v4" />
            <line x1="8" y1="16" x2="8" y2="16" />
            <line x1="16" y1="16" x2="16" y2="16" />
        </svg>
    ),
    X: () => (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    ),
}

const LABEL_OPTIONS = [
    'Portfolio', 'Product', 'Case Study',
    'Pricing Page', 'Landing Page', 'Other',
]

export default function PortfolioPage() {
    const { user } = useAuth()
    const [links, setLinks] = useState([])
    const [loading, setLoading] = useState(true)
    const [scanning, setScanning] = useState(null)
    const [showAddForm, setShowAddForm] = useState(false)
    const [deleteConfirm, setDeleteConfirm] = useState(null)

    const [newUrl, setNewUrl] = useState('')
    const [newLabel, setNewLabel] = useState('Portfolio')
    const [newDescription, setNewDescription] = useState('')
    const [newHighlight, setNewHighlight] = useState('')
    const [adding, setAdding] = useState(false)
    const [scanError, setScanError] = useState('')
    const [addMsg, setAddMsg] = useState('')

    const loadLinks = useCallback(async (signal) => {
        const supabase = createClient()
        const { data, error } = await supabase
            .from('portfolio_links')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
    if (signal?.aborted) return
        if (error) setScanError('Could not load portfolio links. Check your session and database permissions.')
        else setLinks(data || [])
        setLoading(false)
    }, [user])

  useWorkspaceLoad(loadLinks, Boolean(user))

    async function handleAddLink(e) {
        e.preventDefault()
        setAdding(true)
        setAddMsg('')

        try {
            const response = await fetch('/api/portfolio', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: newUrl, label: newLabel, description: newDescription, highlight: newHighlight })
            })
            const link = await response.json()
            if (!response.ok) throw new Error(link.error || 'Could not save the portfolio link.')
            setShowAddForm(false)
            setNewUrl('')
            setNewLabel('Portfolio')
            setNewDescription('')
            setNewHighlight('')
            await loadLinks()
            if (link.warning) setScanError(link.warning)
            else await scanLink(link.id, link.taskId)
        } catch (error) {
            setAddMsg(error.message)
        } finally {
            setAdding(false)
        }
    }

    async function scanLink(linkId, taskId) {
        setScanError('')
        setScanning(linkId)
        try {
            const response = await fetch('/api/portfolio/scan', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ linkId, taskId }),
            })
            if (!response.ok) throw new Error((await response.json()).error || 'Scan failed')
        } catch (err) {
            setScanError(err.message || 'Scan failed.')
        }
        await loadLinks()
        setScanning(null)
    }

    async function deleteLink(linkId) {
        const supabase = createClient()
        const { error } = await supabase
            .from('portfolio_links')
            .delete()
            .eq('id', linkId)
            .eq('user_id', user.id)
        if (error) setScanError('Could not delete the link. Refresh your session and retry.')
        setDeleteConfirm(null)
        loadLinks()
    }

    return (
        <div className="workspace-view">

            {scanError && <p className="alert alert-danger" role="alert">{scanError}</p>}
            {/* Header */}
            <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-300)',
                flexWrap: 'wrap',
                gap: 'var(--space-100)',
            }}>
                <div className="page-header" style={{ marginBottom: 0 }}>
                    <h1 className="page-title">Portfolio links</h1>
                    <p className="page-subtitle">
                        Gemini receives the public page text and your notes for analysis. Use only authorized, non-personal business content. Exclude private or confidential information.
                    </p>
                </div>
                <button
                    onClick={() => setShowAddForm(!showAddForm)}
                    className={showAddForm ? 'btn-secondary' : 'btn-primary'}
                >
                    {showAddForm ? (
                        <><Icons.X /> Cancel</>
                    ) : (
                        <><Icons.Plus /> Add link</>
                    )}
                </button>
            </div>

            {/* Add Form */}
            {showAddForm && (
                <div className="card" style={{ marginBottom: 'var(--space-200)' }}>
                    <h3 className="section-title" style={{ marginBottom: 'var(--space-200)' }}>
                        Add new link
                    </h3>
                    <form onSubmit={handleAddLink}>

                        <div className="form-group">
                            <label htmlFor="newUrl" className="label">URL</label>
                            <div style={{ position: 'relative' }}>
                                <span style={{
                                    position: 'absolute', left: '10px',
                                    top: '50%', transform: 'translateY(-50%)',
                                    color: 'var(--muted-foreground)', display: 'flex',
                                }}>
                                    <Icons.Link />
                                </span>
                                <input id="newUrl"
                                    className="input"
                                    type="text"
                                    value={newUrl}
                                    onChange={(e) => setNewUrl(e.target.value)}
                                    placeholder="https://yourportfolio.com"
                                    style={{ paddingLeft: 'var(--space-400)' }}
                                    required
                                />
                            </div>
                        </div>

                        {/* Label Pills */}
                        <div className="form-group">
                            <label className="label">What is this link?</label>
                            <div style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 'var(--space-50)',
                            }}>
                                {LABEL_OPTIONS.map((opt) => (
                                    <button
                                        key={opt}
                                        type="button"
                                        onClick={() => setNewLabel(opt)}
                                        className={`pill ${newLabel === opt ? 'active' : ''}`}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 'var(--space-100)',
                        }}
                            className="form-two-col"
                        >
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label htmlFor="newDescription" className="label">
                                    Your main service
                                    <span className="label-optional">optional</span>
                                </label>
                                <input id="newDescription"
                                    className="input"
                                    type="text"
                                    value={newDescription}
                                    onChange={(e) => setNewDescription(e.target.value)}
                                    placeholder="Web design from $299"
                                />
                            </div>

                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label htmlFor="newHighlight" className="label">
                                    Project to highlight
                                    <span className="label-optional">optional</span>
                                </label>
                                <input id="newHighlight"
                                    className="input"
                                    type="text"
                                    value={newHighlight}
                                    onChange={(e) => setNewHighlight(e.target.value)}
                                    placeholder="Dentora dental website"
                                />
                            </div>
                        </div>

                        {addMsg && (
                            <div role="status" className={`alert ${!addMsg.startsWith('Scanning')
                                ? 'alert-danger' : 'alert-info'}`}
                                style={{ marginTop: 'var(--space-100)' }}>
                                {addMsg}
                            </div>
                        )}

                        <div style={{
                            display: 'flex',
                            gap: 'var(--space-75)',
                            marginTop: 'var(--space-200)',
                        }}>
                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={adding}
                            >
                                {adding ? (
                                    <>
                                        <div className="spinner"
                                            style={{ width: '14px', height: '14px' }} />
                                        Adding...
                                    </>
                                ) : (
                                    <><Icons.Plus /> Add and scan</>
                                )}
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

            {/* Links Grid */}
            {loading ? (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                    gap: 'var(--space-100)',
                }}>
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="card animate-pulse">
                            <div style={{
                                height: '14px',
                                background: 'var(--muted)',
                                borderRadius: '4px',
                                width: '60%',
                                marginBottom: 'var(--space-75)',
                            }} />
                            <div style={{
                                height: '10px',
                                background: 'var(--muted)',
                                borderRadius: '4px',
                                width: '40%',
                            }} />
                        </div>
                    ))}
                </div>
            ) : links.length === 0 ? (
                <div className="card">
                    <div className="empty-state">

                        <p className="empty-title">No links added yet</p>
                        <p className="empty-desc">
                            Add your portfolio or product links so AI can read
                            them and write better personalized outreach emails
                        </p>
                        <button
                            onClick={() => setShowAddForm(true)}
                            className="btn-primary"
                            style={{ marginTop: 'var(--space-50)' }}
                        >
                            <Icons.Plus /> Add your first link
                        </button>
                    </div>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                    gap: 'var(--space-100)',
                }}>
                    {links.map((link) => (
                        <div key={link.id} className="card" style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--space-100)',
                        }}>

                            {/* Link Header */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'flex-start',
                                justifyContent: 'space-between',
                                gap: 'var(--space-75)',
                            }}>
                                <div style={{ flex: 1, overflow: 'hidden' }}>
                                    <span className="badge badge-purple"
                                        style={{ marginBottom: 'var(--space-50)' }}>
                                        {link.label}
                                    </span>
                                    <p style={{
                                        fontSize: 'var(--text-sm)',
                                        color: 'var(--primary)',
                                        margin: 0,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--space-50)',
                                    }}>
                                        <Icons.Link />
                                        {link.url}
                                    </p>
                                </div>
                            </div>

                            {/* AI Summary */}
                            <div style={{
                                padding: 'var(--space-75) var(--space-100)',
                                borderRadius: 'var(--radius-sm)',
                                background: 'var(--background)',
                                border: '1px solid var(--card-border)',
                                minHeight: '60px',
                                flex: 1,
                            }}>
                                {scanning === link.id ? (
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--space-75)',
                                        color: 'var(--muted-foreground)',
                                        fontSize: 'var(--text-sm)',
                                    }}>
                                        <div className="spinner"
                                            style={{ width: '12px', height: '12px' }} />
                                        AI is reading your link...
                                    </div>
                                ) : link.ai_summary ? (
                                    <p style={{
                                        fontSize: 'var(--text-sm)',
                                        color: 'var(--muted-foreground)',
                                        lineHeight: '1.6',
                                        margin: 0,
                                        display: 'flex',
                                        gap: 'var(--space-50)',
                                    }}>
                                        <span style={{
                                            color: 'var(--secondary)',
                                            flexShrink: 0,
                                            marginTop: 'var(--space-0)',
                                        }}>
                                            <Icons.Bot />
                                        </span>
                                        {link.ai_summary}
                                    </p>
                                ) : (
                                    <p style={{
                                        fontSize: 'var(--text-sm)',
                                        color: 'var(--muted-foreground)',
                                        margin: 0,
                                        fontStyle: 'normal',
                                    }}>
                                        No saved summary yet
                                    </p>
                                )}
                            </div>

                            {link.scan_status && <p role="status">Scan {link.scan_status.replaceAll('_', ' ')}{link.scan_reason ? ' · ' + link.scan_reason : ''}</p>}
                            {/* Last Scanned */}
                            {link.last_scanned && (
                                <p style={{
                                    fontSize: 'var(--text-xs)',
                                    color: 'var(--muted-foreground)',
                                    margin: 0,
                                }}>
                                    Scanned{' '}
                                    {new Date(link.last_scanned).toLocaleDateString()}
                                </p>
                            )}

                            {/* Actions */}
                            <div style={{
                                display: 'flex',
                                gap: 'var(--space-50)',
                                flexWrap: 'wrap',
                            }}>
                                <button
                                    onClick={() => scanLink(link.id)}
                                    disabled={scanning === link.id}
                                    className="btn-secondary"
                                    style={{ fontSize: 'var(--text-sm)', padding: 'var(--space-50) var(--space-75)' }}
                                >
                                    <Icons.Refresh />
                                    Rescan
                                </button>

                                <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-secondary"
                                    style={{ fontSize: 'var(--text-sm)', padding: 'var(--space-50) var(--space-75)' }}
                                >
                                    <Icons.ExternalLink />
                                    Open
                                </a>

                                {deleteConfirm === link.id ? (
                                    <>
                                        <button
                                            onClick={() => deleteLink(link.id)}
                                            className="btn-danger"
                                            style={{ fontSize: 'var(--text-sm)', padding: 'var(--space-50) var(--space-75)' }}
                                        >
                                            Confirm
                                        </button>
                                        <button
                                            onClick={() => setDeleteConfirm(null)}
                                            className="btn-secondary"
                                            style={{ fontSize: 'var(--text-sm)', padding: 'var(--space-50) var(--space-75)' }}
                                        >
                                            Cancel
                                        </button>
                                    </>
                                ) : (
                                    <button aria-label="Delete"
                                        onClick={() => setDeleteConfirm(link.id)}
                                        className="btn-danger"
                                        style={{ fontSize: 'var(--text-sm)', padding: 'var(--space-50) var(--space-75)' }}
                                    >
                                        <Icons.Trash />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <style jsx global>{`
        @media (max-width: 600px) {
          .form-two-col {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
        </div>
    )
}
