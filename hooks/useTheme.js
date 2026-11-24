'use client'
import { useSyncExternalStore } from 'react'

function subscribe(listener) {
  const syncFromStorage = (event) => {
    if (event.key === 'colde-theme' || event.key === null) {
      document.documentElement.classList.toggle('dark', localStorage.getItem('colde-theme') === 'dark')
      listener()
    }
  }
  window.addEventListener('storage', syncFromStorage)
  window.addEventListener('colde-theme-change', listener)
  return () => {
    window.removeEventListener('storage', syncFromStorage)
    window.removeEventListener('colde-theme-change', listener)
  }
}

function readTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem('colde-theme', isDark ? 'dark' : 'light')
  } catch {
    // The selection still applies for this page when storage is unavailable.
  }
  window.dispatchEvent(new Event('colde-theme-change'))
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'light')
  return { theme, toggleTheme }
}
