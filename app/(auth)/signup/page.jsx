'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const Icons = {
  User: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Building: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  ),
  Mail: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Lock: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Send: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="white" strokeWidth="2" strokeLinecap="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Google: () => (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  ),
}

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
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, agency_name: agencyName },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  async function handleGoogleSignup() {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  // Success Screen
  if (success) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--background)',
        padding: '24px',
      }}>
        <div style={{
          textAlign: 'center',
          maxWidth: '400px',
          width: '100%',
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #6366F1, #06B6D4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}>
            <Icons.Mail />
          </div>
          <h2 style={{
            fontSize: '22px',
            fontWeight: '700',
            color: 'var(--foreground)',
            margin: '0 0 10px',
          }}>
            Check your email
          </h2>
          <p style={{
            fontSize: '14px',
            color: 'var(--muted-foreground)',
            lineHeight: '1.6',
            margin: '0 0 24px',
          }}>
            We sent a verification link to{' '}
            <strong style={{ color: 'var(--foreground)' }}>
              {email}
            </strong>.
            Click the link to activate your account.
          </p>
          <Link href="/login" className="btn-primary"
            style={{ justifyContent: 'center' }}>
            Back to sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      backgroundColor: 'var(--background)',
    }}>

      {/* Left Panel */}
      <div
        className="auth-left-panel"
        style={{
          width: '45%',
          background: 'linear-gradient(135deg, #0A1020 0%, #0F1729 50%, #141E33 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '40px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Decorations */}
        <div style={{
          position: 'absolute',
          top: '-80px', right: '-80px',
          width: '300px', height: '300px',
          borderRadius: '50%',
          background: 'rgba(99,102,241,0.08)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-60px', left: '-60px',
          width: '250px', height: '250px',
          borderRadius: '50%',
          background: 'rgba(6,182,212,0.06)',
          pointerEvents: 'none',
        }} />

        {/* Logo */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}>
          <div style={{
            width: '38px', height: '38px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #6366F1, #06B6D4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <Icons.Send />
          </div>
          <span style={{
            fontSize: '20px',
            fontWeight: '700',
            color: '#F1F5F9',
            letterSpacing: '-0.3px',
          }}>
            ColdE
          </span>
        </div>

        {/* Features List */}
        <div>
          <h2 style={{
            fontSize: '24px',
            fontWeight: '700',
            color: '#F1F5F9',
            letterSpacing: '-0.5px',
            lineHeight: '1.3',
            marginBottom: '24px',
          }}>
            Start getting{' '}
            <span style={{
              background: 'linear-gradient(135deg, #6366F1, #06B6D4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              international clients
            </span>
          </h2>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}>
            {[
              'AI writes personalized emails for each business',
              'Finds businesses without websites automatically',
              'Sends emails 24/7 even when you are offline',
              'Full dashboard to track every email sent',
              'Must Include and Must Not Include controls',
            ].map((feature) => (
              <div key={feature} style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}>
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: 'rgba(99,102,241,0.2)',
                  border: '1px solid rgba(99,102,241,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  color: '#6366F1',
                  marginTop: '1px',
                }}>
                  <Icons.Check />
                </div>
                <p style={{
                  fontSize: '13px',
                  color: '#94A3B8',
                  margin: 0,
                  lineHeight: '1.5',
                }}>
                  {feature}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <p style={{
          fontSize: '12px',
          color: '#475569',
          margin: 0,
        }}>
          Free to start. No credit card required.
        </p>
      </div>

      {/* Right Panel — Form */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px',
        overflowY: 'auto',
      }}>
        <div style={{ width: '100%', maxWidth: '380px' }}>

          <div style={{ marginBottom: '24px' }}>
            <h1 style={{
              fontSize: '22px',
              fontWeight: '700',
              color: 'var(--foreground)',
              margin: '0 0 6px',
              letterSpacing: '-0.3px',
            }}>
              Create your account
            </h1>
            <p style={{
              fontSize: '13px',
              color: 'var(--muted-foreground)',
              margin: 0,
            }}>
              Start finding international clients today
            </p>
          </div>

          {/* Google */}
          <button
            onClick={handleGoogleSignup}
            style={{
              width: '100%',
              padding: '11px',
              borderRadius: '8px',
              border: '1px solid var(--card-border)',
              backgroundColor: 'var(--card)',
              color: 'var(--foreground)',
              fontSize: '13px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              transition: 'all 0.15s ease',
              marginBottom: '20px',
            }}
          >
            <Icons.Google />
            Continue with Google
          </button>

          {/* Divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '20px',
          }}>
            <div style={{
              flex: 1, height: '1px',
              background: 'var(--card-border)',
            }} />
            <span style={{
              fontSize: '12px',
              color: 'var(--muted-foreground)',
            }}>
              or
            </span>
            <div style={{
              flex: 1, height: '1px',
              background: 'var(--card-border)',
            }} />
          </div>

          {/* Error */}
          {error && (
            <div className="alert alert-danger"
              style={{ marginBottom: '16px' }}>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSignup}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
            }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label">Full name</label>
                <div style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute',
                    left: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted-foreground)',
                    display: 'flex',
                  }}>
                    <Icons.User />
                  </span>
                  <input
                    className="input"
                    type="text"
                    placeholder="Sarif"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    style={{ paddingLeft: '34px' }}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label">
                  Agency
                  <span className="label-optional">optional</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute',
                    left: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--muted-foreground)',
                    display: 'flex',
                  }}>
                    <Icons.Building />
                  </span>
                  <input
                    className="input"
                    type="text"
                    placeholder="ColdE"
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    style={{ paddingLeft: '34px' }}
                  />
                </div>
              </div>
            </div>

            <div className="form-group" style={{ marginTop: '12px' }}>
              <label className="label">Email address</label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--muted-foreground)',
                  display: 'flex',
                }}>
                  <Icons.Mail />
                </span>
                <input
                  className="input"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="label">Password</label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--muted-foreground)',
                  display: 'flex',
                }}>
                  <Icons.Lock />
                </span>
                <input
                  className="input"
                  type="password"
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="label">Confirm password</label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--muted-foreground)',
                  display: 'flex',
                }}>
                  <Icons.Lock />
                </span>
                <input
                  className="input"
                  type="password"
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '11px',
                fontSize: '14px',
              }}
            >
              {loading ? (
                <>
                  <div className="spinner"
                    style={{ width: '16px', height: '16px' }} />
                  Creating account...
                </>
              ) : 'Create free account'}
            </button>
          </form>

          <p style={{
            textAlign: 'center',
            marginTop: '18px',
            fontSize: '13px',
            color: 'var(--muted-foreground)',
          }}>
            Already have an account?{' '}
            <Link href="/login" style={{
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '600',
            }}>
              Sign in
            </Link>
          </p>

          <p style={{
            textAlign: 'center',
            marginTop: '12px',
            fontSize: '11px',
            color: 'var(--muted-foreground)',
          }}>
            By signing up you agree to our Terms of Service
          </p>
        </div>
      </div>

      <style jsx global>{`
        @media (max-width: 768px) {
          .auth-left-panel {
            display: none !important;
          }
        }
      `}</style>
    </div>
  )
}