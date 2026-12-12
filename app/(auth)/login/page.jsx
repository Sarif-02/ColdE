'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Brand from '@/components/Brand'
import ThemeButton from '@/components/ThemeButton'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }
    router.push('/dashboard')
    router.refresh()
  }

  async function handleGoogleLogin() {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) setError('Google sign-in unavailable. Use your verified email instead.')
  }

  return (
    <main className="auth-desk">
      <header>
        <Brand />
        <ThemeButton />
      </header>
      <section className="auth-sheet">
        <h1 className="heading-3">Sign in to ColdE</h1>
        <p className="page-subtitle">Open your campaigns, drafts and replies.</p>
        <button type="button" className="btn-secondary" onClick={handleGoogleLogin}>
          Continue with Google
        </button>
        <div className="auth-divider">or use email</div>
        {error && (
          <p className="alert alert-danger" role="alert">
            {error}
          </p>
        )}
        <form onSubmit={handleLogin}>
          <label className="form-group">
            <span className="label">Email address</span>
            <input
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label className="form-group">
            <span className="label">Password</span>
            <input
              className="input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button
            type="button"
            className="auth-show"
            aria-pressed={showPassword}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? 'Hide password' : 'Show password'}
          </button>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="body-6">
          New to ColdE? <Link href="/signup">Join the beta</Link>
        </p>
      </section>
    </main>
  )
}
