'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Brand from '@/components/Brand'
import ThemeButton from '@/components/ThemeButton'

export default function SignupPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [agencyName, setAgencyName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSignup(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      setLoading(false)
      return
    }

    const supabase = createClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, agency_name: agencyName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setError(['email_address_not_authorized','over_email_send_rate_limit','unexpected_failure'].includes(error.code)
        ? 'Registration email is unavailable. Contact colde.support@gmail.com with the error code ' + error.code + '.'
        : error.message)
      setLoading(false)
      return
    }

    if (data.session) {
      router.replace('/dashboard')
      router.refresh()
      return
    }
    setSuccess(true)
    setLoading(false)
  }

  async function handleGoogleSignup() {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) setError('Google sign-in unavailable. Contact support for access.')
  }

  return (
    <main className="auth-desk">
      <header>
        <Brand />
        <ThemeButton />
      </header>
      <section className="auth-sheet">
        {success ? (
          <div role="status">
            <h1 className="heading-3">Check your inbox</h1>
            <p>If confirmation is required, follow the link for {email} in this browser. Then sign in and open Billing to activate your invitation.</p>
            <Link href="/login">Back to sign in</Link>
          </div>
        ) : (
          <>
            <h1 className="heading-3">Join the ColdE beta</h1>
            <p className="page-subtitle">Use your invited email. After verification, enter your code under Billing. No payment required. Email confirmation may be limited during setup.</p>
            <button type="button" className="btn-secondary" onClick={handleGoogleSignup}>
              Continue with Google
            </button>
            <div className="auth-divider">or use email</div>
            {error && (
              <p className="alert alert-danger" role="alert">
                {error}
              </p>
            )}
            <form onSubmit={handleSignup}>
              <label className="form-group">
                <span className="label">Full name</span>
                <input
                  className="input"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </label>
              <label className="form-group">
                <span className="label">Agency name (optional)</span>
                <input
                  className="input"
                  type="text"
                  autoComplete="organization"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                />
              </label>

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
                <span className="label">Password (at least 8 characters)</span>
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </label>
              <label className="form-group">
                <span className="label">Confirm password</span>
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </label>
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>
            <p className="body-6">
              For professional users aged 18 or older. By registering you agree to the <Link href="/terms">Terms</Link> and <Link href="/acceptable-use">Acceptable use policy</Link>. Read our <Link href="/privacy">Privacy policy</Link>. <Link href="/support">Need help?</Link>
            </p>
            <p className="body-6">
              Already have an account? <Link href="/login">Sign in</Link>
            </p>
          </>
        )}
      </section>
    </main>
  )
}
