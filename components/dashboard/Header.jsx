'use client'
import { useTheme } from '@/hooks/useTheme'

const Icons = {
  Menu: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
  Sun: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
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
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  ),
  Bell: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  Search: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
}

export default function Header({ profile, title, subtitle, onMenuClick }) {
  const { theme, toggleTheme } = useTheme()

  function getGreeting() {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <header style={{
      height: '60px',
      backgroundColor: 'var(--card)',
      borderBottom: '1px solid var(--card-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      gap: '16px',
    }}>

      {/* Left */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>

        {/* Mobile Menu Button */}
        <button
          onClick={onMenuClick}
          className="mobile-menu-btn btn-icon"
          style={{ display: 'none' }}
          aria-label="Open menu"
        >
          <Icons.Menu />
        </button>

        {/* Search Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--background)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '7px 12px',
          minWidth: '200px',
        }}
          className="header-search"
        >
          <span style={{ color: 'var(--muted-foreground)', display: 'flex' }}>
            <Icons.Search />
          </span>
          <span style={{
            fontSize: '13px',
            color: 'var(--muted-foreground)',
          }}>
            Search...
          </span>
          <span style={{
            marginLeft: 'auto',
            fontSize: '11px',
            color: 'var(--muted-foreground)',
            background: 'var(--muted)',
            padding: '2px 6px',
            borderRadius: '4px',
            fontFamily: 'monospace',
          }}>
            ⌘K
          </span>
        </div>
      </div>

      {/* Right */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="btn-icon"
          title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
        >
          {theme === 'dark' ? <Icons.Sun /> : <Icons.Moon />}
        </button>

        {/* Notification Bell */}
        <button className="btn-icon" title="Notifications">
          <Icons.Bell />
        </button>

        {/* Divider */}
        <div style={{
          width: '1px',
          height: '24px',
          background: 'var(--card-border)',
        }} />

        {/* User Info */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 8px',
          borderRadius: '8px',
          cursor: 'pointer',
          transition: 'background 0.15s ease',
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
          <div className="header-user-info">
            <p style={{
              fontSize: '13px',
              fontWeight: '600',
              color: 'var(--foreground)',
              margin: 0,
              whiteSpace: 'nowrap',
            }}>
              {profile?.full_name || 'Sarif'}
            </p>
            <p style={{
              fontSize: '11px',
              color: 'var(--muted-foreground)',
              margin: 0,
              whiteSpace: 'nowrap',
            }}>
              {profile?.role === 'admin' ? '⚡ Admin' : 'Free Plan'}
            </p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .mobile-menu-btn { display: flex !important; }
          .header-search { display: none !important; }
          .header-user-info { display: none !important; }
        }
      `}</style>
    </header>
  )
}