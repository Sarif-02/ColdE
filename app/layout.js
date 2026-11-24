import localFont from 'next/font/local'
import './globals.css'

const manrope = localFont({
  src: './fonts/manrope.ttf',
  variable: '--font-manrope',
  weight: '200 800',
  display: 'swap',
})
const geist = localFont({
  src: './fonts/geist-latin.woff2',
  variable: '--font-geist',
  weight: '100 900',
  display: 'swap',
})
const mono = localFont({
  src: './fonts/geist-mono-latin.woff2',
  variable: '--font-mono',
  weight: '100 900',
  display: 'swap',
  preload: false,
})

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'http://localhost:3000'),
  ),
  title: 'ColdE | Find clients who need their first website',
  description:
    'Find small businesses without websites, write a personal introduction, and schedule outreach from your own Gmail. Built for freelance web designers and developers.',
}

const applySavedTheme = `try {
  document.documentElement.classList.toggle('dark', localStorage.getItem('colde-theme') === 'dark')
} catch {}`

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${geist.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedTheme }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
