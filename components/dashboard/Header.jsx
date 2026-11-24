'use client'
import ThemeButton from '@/components/ThemeButton'

export default function Header({ profile, title, subtitle, onMenuClick }) {
  return (
    <header className="desk-header">
      <button className="btn-secondary desk-menu" type="button" onClick={onMenuClick}>
        Menu
      </button>
      <div>
        <strong>{title || profile?.agency_name || 'Your workspace'}</strong>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <ThemeButton />
    </header>
  )
}
