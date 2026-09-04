'use client'
import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/hooks/useTheme'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const adminNav = [
  { label: 'Overview', href: '/admin', icon: '📊' },
  { label: 'All Users', href: '/admin/users', icon: '👥' },
  { label: 'All Emails', href: '/admin/emails', icon: '📧' },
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

  // Show loading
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
          style={{ width: '32px', height: '32px' }} />
      </div>
    )
  }

  // Block non-admins
  if (profile && profile.role !== 'admin') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
        textAlign: 'center',
        padding: '24px',
      }}>
        <div>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>
            🚫
          </div>
          <h2 style={{
            fontSize: '20px',
            fontWeight: '700',
            color: 'var(--foreground)',
            marginBottom: '8px',
          }}>
            Access Denied
          </h2>
          <p style={{
            color: 'var(--muted-foreground)',
            fontSize: '14px',
            marginBottom: '20px',
          }}>
            You don't have admin access
          </p>
          <Link href="/dashboard" className="btn-primary">
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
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
        padding: '20px 16px',
        borderBottom: '1px solid var(--sidebar-border)',
      }}>
        <h1 style={{
          fontSize: '20px',
          fontWeight: '800',
          background: 'linear-gradient(135deg, #6c47ff, #a78bfa)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          margin: 0,
        }}>
          ColdE Admin
        </h1>
        <p style={{
          fontSize: '11px',
          color: 'var(--muted-foreground)',
          marginTop: '2px',
        }}>
          Control Panel
        </p>
      </div>

      {/* Back to Dashboard */}
      <div style={{ padding: '12px 8px 0' }}>
        <Link
          href="/dashboard"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 10px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '13px',
            color: 'var(--muted-foreground)',
            marginBottom: '8px',
            transition: 'all 0.15s ease',
          }}
        >
          ← Back to Dashboard
        </Link>

        {/* Admin Nav */}
        {adminNav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 10px',
              borderRadius: '8px',
              marginBottom: '2px',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: isActive(item.href) ? '600' : '400',
              color: isActive(item.href)
                ? 'var(--primary)'
                : 'var(--muted-foreground)',
              backgroundColor: isActive(item.href)
                ? 'rgba(108,71,255,0.1)'
                : 'transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </div>

      {/* Bottom */}
      <div style={{
        marginTop: 'auto',
        padding: '12px 8px',
        borderTop: '1px solid var(--sidebar-border)',
      }}>
        <button
          onClick={toggleTheme}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--muted-foreground)',
            fontSize: '13px',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--muted-foreground)',
            fontSize: '13px',
            cursor: 'pointer',
            width: '100%',
          }}
        >
          🚪 {loggingOut ? 'Logging out...' : 'Logout'}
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
      <div style={{ display: 'none' }}
        className="admin-desktop-sidebar">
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
              backgroundColor: 'rgba(0,0,0,0.5)',
              zIndex: 99,
            }}
          />
          {sidebar}
        </>
      )}

      {/* Main Content */}
      <div style={{
        flex: 1,
        marginLeft: '220px',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
      }}
        className="admin-main"
      >
        {/* Top Bar */}
        <div style={{
          height: '56px',
          backgroundColor: 'var(--background)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}>
          <button
            onClick={() => setMobileOpen(true)}
            className="admin-menu-btn"
            style={{
              display: 'none',
              padding: '6px',
              borderRadius: '6px',
              border: '1px solid var(--border)',
              backgroundColor: 'var(--secondary)',
              cursor: 'pointer',
              fontSize: '16px',
            }}
          >
            ☰
          </button>

          <span style={{
            fontSize: '13px',
            color: 'var(--muted-foreground)',
          }}>
            🛡️ Admin Panel — {profile?.full_name || 'Admin'}
          </span>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <span className="badge badge-purple">Admin</span>
          </div>
        </div>

        {/* Page */}
        <main style={{ flex: 1, padding: '24px' }}
          className="admin-main-padding">
          {children}
        </main>
      </div>

      <style jsx global>{`
        @media (min-width: 768px) {
          .admin-desktop-sidebar {
            display: block !important;
          }
        }
        @media (max-width: 768px) {
          .admin-main {
            margin-left: 0 !important;
          }
          .admin-main-padding {
            padding: 16px !important;
          }
          .admin-menu-btn {
            display: flex !important;
          }
        }
      `}</style>
    </div>
  )
}