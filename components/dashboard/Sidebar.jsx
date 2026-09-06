'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from '@/hooks/useTheme'
import { createClient } from '@/lib/supabase/client'

// SVG Icons — clean and minimal
const Icons = {
  Dashboard: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  ),
  Campaigns: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  Send: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Log: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  Portfolio: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
  Settings: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  Admin: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Sun: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  ),
  Moon: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  Logout: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round"
      strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
  Plus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
}

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: Icons.Dashboard },
  { label: 'Campaigns', href: '/dashboard/campaigns', icon: Icons.Campaigns },
  { label: 'Send Emails', href: '/dashboard/emails', icon: Icons.Send },
  { label: 'Email Log', href: '/dashboard/log', icon: Icons.Log },
  { label: 'Portfolio', href: '/dashboard/portfolio', icon: Icons.Portfolio },
  { label: 'Settings', href: '/dashboard/settings', icon: Icons.Settings },
]

export default function Sidebar({ profile, isMobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  function isActive(href) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  const sidebar = (
    <div style={{
      width: '220px',
      height: '100vh',
      backgroundColor: 'var(--sidebar)',
      borderRight: '1px solid var(--sidebar-border)',
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 100,
    }}>

      {/* Logo */}
      <div style={{
        padding: '20px 16px 16px',
        borderBottom: '1px solid var(--sidebar-border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #6366F1, #06B6D4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Icons.Send />
          </div>
          <div>
            <p style={{
              fontSize: '15px',
              fontWeight: '700',
              color: '#F1F5F9',
              margin: 0,
              letterSpacing: '-0.3px',
            }}>
              ColdE
            </p>
            <p style={{
              fontSize: '10px',
              color: 'var(--sidebar-text)',
              margin: 0,
            }}>
              AI Outreach
            </p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid var(--sidebar-border)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '8px 10px',
          borderRadius: '8px',
          background: 'rgba(255,255,255,0.04)',
        }}>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366F1, #885CF6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: '700',
            fontSize: '12px',
            flexShrink: 0,
          }}>
            {profile?.full_name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <p style={{
              fontSize: '12px',
              fontWeight: '600',
              color: '#F1F5F9',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {profile?.full_name || 'Sarif'}
            </p>
            <p style={{
              fontSize: '10px',
              color: 'var(--sidebar-text)',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {profile?.agency_name || 'ColdE'}
            </p>
          </div>
        </div>
      </div>

      {/* Nav Section Label */}
      <div style={{ padding: '14px 16px 6px' }}>
        <p style={{
          fontSize: '10px',
          fontWeight: '600',
          color: 'var(--sidebar-text)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          margin: 0,
        }}>
          Platform
        </p>
      </div>

      {/* Navigation */}
      <nav style={{
        flex: 1,
        padding: '0 8px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
      }}>
        {navItems.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 12px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: active ? '600' : '500',
                color: active ? 'var(--primary)' : 'var(--sidebar-text)',
                backgroundColor: active
                  ? 'rgba(99,102,241,0.12)'
                  : 'transparent',
                transition: 'all 0.15s ease',
                border: active
                  ? '1px solid rgba(99,102,241,0.15)'
                  : '1px solid transparent',
              }}
            >
              <span style={{
                color: active ? 'var(--primary)' : 'var(--sidebar-text)',
                display: 'flex',
                flexShrink: 0,
              }}>
                <item.icon />
              </span>
              {item.label}
              {active && (
                <div style={{
                  marginLeft: 'auto',
                  width: '5px',
                  height: '5px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary)',
                  flexShrink: 0,
                }} />
              )}
            </Link>
          )
        })}

        {/* Admin link */}
        {profile?.role === 'admin' && (
          <>
            <div style={{
              padding: '12px 12px 4px',
              marginTop: '4px',
            }}>
              <p style={{
                fontSize: '10px',
                fontWeight: '600',
                color: 'var(--sidebar-text)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                margin: 0,
              }}>
                Admin
              </p>
            </div>
            <Link
              href="/admin"
              onClick={onMobileClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 12px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: pathname.startsWith('/admin') ? '600' : '500',
                color: pathname.startsWith('/admin')
                  ? '#F59E0B'
                  : 'var(--sidebar-text)',
                backgroundColor: pathname.startsWith('/admin')
                  ? 'rgba(245,158,11,0.1)'
                  : 'transparent',
                border: pathname.startsWith('/admin')
                  ? '1px solid rgba(245,158,11,0.15)'
                  : '1px solid transparent',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{
                color: pathname.startsWith('/admin')
                  ? '#F59E0B'
                  : 'var(--sidebar-text)',
                display: 'flex',
              }}>
                <Icons.Admin />
              </span>
              Admin Panel
            </Link>
          </>
        )}
      </nav>

      {/* New Campaign Button */}
      <div style={{ padding: '8px' }}>
        <Link
          href="/dashboard/campaigns/new"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '9px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #6366F1, #885CF6)',
            color: 'white',
            fontSize: '12px',
            fontWeight: '600',
            textDecoration: 'none',
            transition: 'opacity 0.15s ease',
          }}
        >
          <Icons.Plus />
          New Campaign
        </Link>
      </div>

      {/* Bottom Actions */}
      <div style={{
        padding: '8px',
        borderTop: '1px solid var(--sidebar-border)',
        display: 'flex',
        gap: '4px',
      }}>
        <button
          onClick={toggleTheme}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid var(--sidebar-border)',
            backgroundColor: 'rgba(255,255,255,0.04)',
            color: 'var(--sidebar-text)',
            fontSize: '12px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {theme === 'dark' ? <Icons.Sun /> : <Icons.Moon />}
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>

        <button
          onClick={handleLogout}
          disabled={loggingOut}
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid var(--sidebar-border)',
            backgroundColor: 'rgba(255,255,255,0.04)',
            color: 'var(--sidebar-text)',
            fontSize: '12px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <Icons.Logout />
          {loggingOut ? '...' : 'Logout'}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop */}
      <div className="desktop-sidebar" style={{ display: 'none' }}>
        {sidebar}
      </div>

      {/* Mobile overlay */}
      {isMobileOpen && (
        <>
          <div
            onClick={onMobileClose}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 99,
            }}
          />
          {sidebar}
        </>
      )}

      <style jsx global>{`
        @media (min-width: 768px) {
          .desktop-sidebar { display: block !important; }
        }
      `}</style>
    </>
  )
}