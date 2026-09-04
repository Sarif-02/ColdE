'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from '@/hooks/useTheme'
import { createClient } from '@/lib/supabase/client'

// Navigation items for regular users
const navItems = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: '📊',
  },
  {
    label: 'Campaigns',
    href: '/dashboard/campaigns',
    icon: '🎯',
  },
  {
    label: 'Send Emails',
    href: '/dashboard/emails',
    icon: '📧',
  },
  {
    label: 'Email Log',
    href: '/dashboard/log',
    icon: '📋',
  },
  {
    label: 'Portfolio Links',
    href: '/dashboard/portfolio',
    icon: '🔗',
  },
  {
    label: 'Settings',
    href: '/dashboard/settings',
    icon: '⚙️',
  },
]

export default function Sidebar({ profile, isMobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()
  const [loggingOut, setLoggingOut] = useState(false)

  // Handle logout
  async function handleLogout() {
    setLoggingOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  // Check if nav item is active
  function isActive(href) {
    if (href === '/dashboard') {
      return pathname === '/dashboard'
    }
    return pathname.startsWith(href)
  }

  const sidebarContent = (
    <div style={{
      width: '240px',
      height: '100vh',
      backgroundColor: 'var(--sidebar)',
      borderRight: '1px solid var(--sidebar-border)',
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 100,
      transition: 'transform 0.3s ease',
    }}>

      {/* Logo */}
      <div style={{
        padding: '24px 20px',
        borderBottom: '1px solid var(--sidebar-border)',
      }}>
        <h1 style={{
          fontSize: '24px',
          fontWeight: '800',
          background: 'linear-gradient(135deg, #6c47ff, #a78bfa)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          margin: 0,
        }}>
          ColdE
        </h1>
        <p style={{
          fontSize: '11px',
          color: 'var(--muted-foreground)',
          marginTop: '2px',
        }}>
          AI Email Outreach
        </p>
      </div>

      {/* User Info */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--sidebar-border)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          {/* Avatar */}
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6c47ff, #a78bfa)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: '700',
            fontSize: '14px',
            flexShrink: 0,
          }}>
            {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <p style={{
              fontSize: '13px',
              fontWeight: '600',
              color: 'var(--foreground)',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {profile?.full_name || 'User'}
            </p>
            <p style={{
              fontSize: '11px',
              color: 'var(--muted-foreground)',
              margin: 0,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {profile?.agency_name || 'My Agency'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{
        flex: 1,
        padding: '12px 12px',
        overflowY: 'auto',
      }}>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={onMobileClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 12px',
              borderRadius: '8px',
              marginBottom: '2px',
              textDecoration: 'none',
              fontSize: '14px',
              fontWeight: isActive(item.href) ? '600' : '400',
              color: isActive(item.href)
                ? 'var(--primary)'
                : 'var(--muted-foreground)',
              backgroundColor: isActive(item.href)
                ? 'rgba(108, 71, 255, 0.1)'
                : 'transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ fontSize: '16px' }}>{item.icon}</span>
            {item.label}
            {/* Active indicator */}
            {isActive(item.href) && (
              <div style={{
                marginLeft: 'auto',
                width: '4px',
                height: '4px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary)',
              }} />
            )}
          </Link>
        ))}

        {/* Admin Link — only show if user is admin */}
        {profile?.role === 'admin' && (
          <>
            <div style={{
              padding: '8px 12px',
              marginTop: '8px',
            }}>
              <p style={{
                fontSize: '10px',
                fontWeight: '600',
                color: 'var(--muted-foreground)',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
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
                padding: '10px 12px',
                borderRadius: '8px',
                marginBottom: '2px',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: pathname.startsWith('/admin') ? '600' : '400',
                color: pathname.startsWith('/admin')
                  ? 'var(--primary)'
                  : 'var(--muted-foreground)',
                backgroundColor: pathname.startsWith('/admin')
                  ? 'rgba(108, 71, 255, 0.1)'
                  : 'transparent',
              }}
            >
              <span style={{ fontSize: '16px' }}>🛡️</span>
              Admin Panel
            </Link>
          </>
        )}
      </nav>

      {/* Bottom Actions */}
      <div style={{
        padding: '12px',
        borderTop: '1px solid var(--sidebar-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--muted-foreground)',
            fontSize: '14px',
            cursor: 'pointer',
            width: '100%',
            textAlign: 'left',
            transition: 'all 0.15s ease',
          }}
        >
          <span style={{ fontSize: '16px' }}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </span>
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>

        {/* Logout */}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'transparent',
            color: 'var(--muted-foreground)',
            fontSize: '14px',
            cursor: 'pointer',
            width: '100%',
            textAlign: 'left',
            transition: 'all 0.15s ease',
          }}
        >
          <span style={{ fontSize: '16px' }}>🚪</span>
          {loggingOut ? 'Logging out...' : 'Logout'}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <div style={{ display: 'none' }} className="desktop-sidebar">
        {sidebarContent}
      </div>

      {/* Mobile Sidebar — shows as overlay */}
      {isMobileOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={onMobileClose}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.5)',
              zIndex: 99,
            }}
          />
          {/* Sidebar */}
          {sidebarContent}
        </>
      )}

      <style jsx global>{`
        @media (min-width: 768px) {
          .desktop-sidebar {
            display: block !important;
          }
        }
      `}</style>
    </>
  )
}