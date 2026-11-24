'use client'
import { useTheme } from '@/hooks/useTheme'

export default function ThemeButton() {
  const { theme, toggleTheme } = useTheme()
  const label = `Use ${theme === 'dark' ? 'light' : 'dark'} theme`
  return (
    <button type="button" className="btn-icon" aria-label={label} title={label} onClick={toggleTheme}>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="8.5" /><path d="M12 3.5a8.5 8.5 0 1 1 0 17z" fill="currentColor" stroke="none" />
      </svg>
    </button>
  )
}
