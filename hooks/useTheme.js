'use client'
import { useState, useEffect } from 'react'

export function useTheme() {
  const [theme, setTheme] = useState('dark')

  // On mount read saved theme
  useEffect(() => {
    const saved = localStorage.getItem('colde-theme')
    if (saved === 'light') {
      setTheme('light')
      document.documentElement.classList.remove('dark')
    } else {
      setTheme('dark')
      document.documentElement.classList.add('dark')
    }
  }, [])

  function toggleTheme() {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)

    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }

    localStorage.setItem('colde-theme', newTheme)
  }

  return { theme, toggleTheme }
}














// 'use client'
// import { useState, useEffect } from 'react'

// // Custom hook to handle dark/light theme switching
// // Saves preference to localStorage so it persists
// // across page refreshes and new sessions
// export function useTheme() {
//   const [theme, setTheme] = useState('dark')

//   // On first load, check if user has a saved preference
//   useEffect(() => {
//     const saved = localStorage.getItem('colde-theme')
//     if (saved) {
//       setTheme(saved)
//       applyTheme(saved)
//     } else {
//       // Default to dark theme
//       applyTheme('dark')
//     }
//   }, [])

//   // Apply theme to document root
//   function applyTheme(t) {
//     if (t === 'dark') {
//       document.documentElement.classList.add('dark')
//     } else {
//       document.documentElement.classList.remove('dark')
//     }
//   }

//   // Toggle between dark and light
//   function toggleTheme() {
//     const newTheme = theme === 'dark' ? 'light' : 'dark'
//     setTheme(newTheme)
//     applyTheme(newTheme)
//     localStorage.setItem('colde-theme', newTheme)
//   }

//   return { theme, toggleTheme }
// }