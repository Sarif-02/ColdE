'use client'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const Icons = {
  Dashboard: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  ),
  Users: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Mail: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  ),
  Sun: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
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
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  Logout: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
  Shield: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Menu: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
}

const adminNav = [
  { label: 'Overview', href: '/admin', icon: Icons.Dashboard },
  { label: 'All Users', href: '/admin/users', icon: Icons.Users },
  { label: 'All Emails', href: '/admin/emails', icon: Icons.Mail },
]

export default function AdminLayout({ children }) {
  const { profile, loading } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  function isActive(href) {
    if (href === '/admin') return pathname === '/admin'
    return pathname.startsWith(href)
  }

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
      }}>
        <div className="spinner"
          style={{ width: '28px', height: '28px' }} />
      </div>
    )
  }

  if (profile && profile.role !== 'admin') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
        padding: '24px',
      }}>
        <div style={{ textAlign: 'center', maxWidth: '360px' }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: '24px',
          }}>
            🚫
          </div>
          <h2 style={{
            fontSize: '18px',
            fontWeight: '700',
            color: 'var(--foreground)',
            marginBottom: '8px',
          }}>
            Access denied
          </h2>
          <p style={{
            color: 'var(--muted-foreground)',
            fontSize: '13px',
            marginBottom: '20px',
          }}>
            You don't have admin access.
            Your role is: <strong>{profile?.role}</strong>
          </p>
          <Link href="/dashboard" className="btn-primary">
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  const sidebar = (
    <div style={{
      width: '210px',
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
        padding: '18px 16px',
        borderBottom: '1px solid var(--sidebar-border)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #F59E0B, #EF4444)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
          }}>
            <Icons.Shield />
          </div>
          <div>
            <p style={{
              fontSize: '13px',
              fontWeight: '700',
              color: '#F1F5F9',
              margin: 0,
            }}>
              ColdE Admin
            </p>
            <p style={{
              fontSize: '10px',
              color: 'var(--sidebar-text)',
              margin: 0,
            }}>
              Control panel
            </p>
          </div>
        </div>
      </div>

      {/* Back to Dashboard */}
      <div style={{ padding: '10px 8px 4px' }}>
        <Link
          href="/dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 10px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '12px',
            color: 'var(--sidebar-text)',
            transition: 'all 0.15s ease',
            marginBottom: '8px',
          }}
        >
          <Icons.ArrowLeft />
          Back to dashboard
        </Link>

        <p style={{
          fontSize: '10px',
          fontWeight: '600',
          color: 'var(--sidebar-text)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          padding: '4px 10px',
          margin: 0,
        }}>
          Admin
        </p>
      </div>

      {/* Nav */}
      <nav style={{
        flex: 1,
        padding: '4px 8px',
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
      }}>
        {adminNav.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 12px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: active ? '600' : '500',
                color: active
                  ? '#F59E0B'
                  : 'var(--sidebar-text)',
                backgroundColor: active
                  ? 'rgba(245,158,11,0.1)'
                  : 'transparent',
                border: active
                  ? '1px solid rgba(245,158,11,0.15)'
                  : '1px solid transparent',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{
                color: active
                  ? '#F59E0B'
                  : 'var(--sidebar-text)',
                display: 'flex',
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
                  background: '#F59E0B',
                }} />
              )}
            </Link>
          )
        })}
      </nav>

      {/* User Info */}
      <div style={{
        padding: '10px 12px',
        borderTop: '1px solid var(--sidebar-border)',
        marginBottom: '4px',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 8px',
          borderRadius: '8px',
          background: 'rgba(255,255,255,0.04)',
        }}>
          <div style={{
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #F59E0B, #EF4444)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: '700',
            fontSize: '10px',
            flexShrink: 0,
          }}>
            {profile?.full_name?.charAt(0)?.toUpperCase() || 'A'}
          </div>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <p style={{
              fontSize: '11px',
              fontWeight: '600',
              color: '#F1F5F9',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {profile?.full_name || 'Admin'}
            </p>
            <p style={{
              fontSize: '10px',
              color: '#F59E0B',
              margin: 0,
              fontWeight: '600',
            }}>
              ⚡ Admin
            </p>
          </div>
        </div>
      </div>

      {/* Bottom */}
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
            gap: '5px',
            padding: '7px',
            borderRadius: '8px',
            border: '1px solid var(--sidebar-border)',
            background: 'rgba(255,255,255,0.04)',
            color: 'var(--sidebar-text)',
            fontSize: '11px',
            cursor: 'pointer',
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
            gap: '5px',
            padding: '7px',
            borderRadius: '8px',
            border: '1px solid var(--sidebar-border)',
            background: 'rgba(255,255,255,0.04)',
            color: 'var(--sidebar-text)',
            fontSize: '11px',
            cursor: 'pointer',
          }}
        >
          <Icons.Logout />
          {loggingOut ? '...' : 'Logout'}
        </button>
      </div>
    </div>
  )

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: 'var(--background)',
    }}>

      {/* Desktop Sidebar */}
      <div className="admin-desktop-sidebar"
        style={{ display: 'none' }}>
        {sidebar}
      </div>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <>
          <div
            onClick={() => setMobileOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(4px)',
              zIndex: 99,
            }}
          />
          {sidebar}
        </>
      )}

      {/* Main */}
      <div
        className="admin-main"
        style={{
          flex: 1,
          marginLeft: '210px',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        {/* Top Bar */}
        <div style={{
          height: '56px',
          backgroundColor: 'var(--card)',
          borderBottom: '1px solid var(--card-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}>
            <button
              onClick={() => setMobileOpen(true)}
              className="admin-menu-btn btn-icon"
              style={{ display: 'none' }}
            >
              <Icons.Menu />
            </button>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <span style={{
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'rgba(245,158,11,0.1)',
                border: '1px solid rgba(245,158,11,0.2)',
                color: '#F59E0B',
                fontSize: '11px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}>
                ⚡ Admin Panel
              </span>
            </div>
          </div>

          <div style={{
            fontSize: '13px',
            color: 'var(--muted-foreground)',
          }}>
            Logged in as{' '}
            <strong style={{ color: 'var(--foreground)' }}>
              {profile?.full_name}
            </strong>
          </div>
        </div>

        {/* Page Content */}
        <main
          style={{ flex: 1, padding: '24px' }}
          className="admin-main-padding"
        >
          {children}
        </main>
      </div>

      <style jsx global>{`
        @media (min-width: 768px) {
          .admin-desktop-sidebar { display: block !important; }
        }
        @media (max-width: 768px) {
          .admin-main { margin-left: 0 !important; }
          .admin-main-padding { padding: 16px !important; }
          .admin-menu-btn { display: flex !important; }
        }
      `}</style>
    </div>
  )
}