'use client'
import { useState } from 'react'
import { useTheme } from '@/hooks/useTheme'

export default function Header({ profile, title, subtitle }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { theme, toggleTheme } = useTheme()

  return (
    <header style={{
      height: '64px',
      backgroundColor: 'var(--background)',
      borderBottom: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      backdropFilter: 'blur(8px)',
    }}>

      {/* Left — Mobile Menu + Page Title */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
      }}>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            display: 'none',
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--secondary)',
            cursor: 'pointer',
            fontSize: '18px',
          }}
          className="mobile-menu-btn"
        >
          ☰
        </button>

        {/* Page Title */}
        <div>
          <h2 style={{
            fontSize: '16px',
            fontWeight: '700',
            color: 'var(--foreground)',
            margin: 0,
          }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{
              fontSize: '12px',
              color: 'var(--muted-foreground)',
              margin: 0,
            }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right — Theme + User */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          style={{
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--secondary)',
            cursor: 'pointer',
            fontSize: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          title="Toggle theme"
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* User Avatar */}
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
          cursor: 'pointer',
        }}
          title={profile?.full_name || 'User'}
        >
          {profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .mobile-menu-btn {
            display: flex !important;
          }
        }
      `}</style>
    </header>
  )
}