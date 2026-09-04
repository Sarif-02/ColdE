import './globals.css'

export const metadata = {
  title: 'ColdE — AI Powered Email Outreach',
  description: 'Find international clients and send personalized emails automatically with AI',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* This script runs before page loads */}
        {/* It reads saved theme and applies it instantly */}
        {/* Prevents white flash on dark mode */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('colde-theme');
                  if (theme === 'light') {
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.add('dark');
                  }
                } catch(e) {
                  document.documentElement.classList.add('dark');
                }
              })();
            `,
          }}
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  )
}





// import { Inter } from 'next/font/google'
// import './globals.css'

// const inter = Inter({ subsets: ['latin'] })

// export const metadata = {
//   title: 'ColdE — AI Powered Email Outreach',
//   description: 'Find international clients and send personalized emails automatically with AI',
//   keywords: 'cold email, AI outreach, client finder, email automation',
// }

// export default function RootLayout({ children }) {
//   return (
//     <html lang="en" suppressHydrationWarning>
//       <body className={inter.className}>
//         {/* Theme is applied via ThemeProvider in dashboard layout */}
//         {children}
//       </body>
//     </html>
//   )
// }