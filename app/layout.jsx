import './globals.css'

export const metadata = {
  title: 'ColdE — AI Powered Email Outreach',
  description: 'Find international clients and send personalized emails automatically with AI',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
      </body>
    </html>
  )
}