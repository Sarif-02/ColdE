'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const Icons = {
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
  Eye: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  EyeOff: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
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
      email, password,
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
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      backgroundColor: 'var(--background)',
    }}>

      {/* Left Panel — Branding */}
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
        {/* Background decoration */}
        <div style={{
          position: 'absolute',
          top: '-80px',
          right: '-80px',
          width: '300px',
          height: '300px',
          borderRadius: '50%',
          background: 'rgba(99,102,241,0.08)',
          pointerEvents: 'none',
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-60px',
          left: '-60px',
          width: '250px',
          height: '250px',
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
            width: '38px',
            height: '38px',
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

        {/* Middle Content */}
        <div>
          <h2 style={{
            fontSize: '28px',
            fontWeight: '700',
            color: '#F1F5F9',
            letterSpacing: '-0.5px',
            lineHeight: '1.3',
            marginBottom: '16px',
          }}>
            Find clients while{' '}
            <span style={{
              background: 'linear-gradient(135deg, #6366F1, #06B6D4)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>
              you sleep
            </span>
          </h2>
          <p style={{
            fontSize: '14px',
            color: '#64748B',
            lineHeight: '1.7',
            maxWidth: '320px',
          }}>
            ColdE finds businesses without websites and sends
            them personalized AI emails automatically — 24/7.
          </p>

          {/* Stats Row */}
          <div style={{
            display: 'flex',
            gap: '24px',
            marginTop: '32px',
          }}>
            {[
              { value: '24/7', label: 'Automated' },
              { value: 'AI', label: 'Personalized' },
              { value: '∞', label: 'Scalable' },
            ].map((s) => (
              <div key={s.label}>
                <p style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#6366F1',
                  margin: 0,
                }}>
                  {s.value}
                </p>
                <p style={{
                  fontSize: '12px',
                  color: '#64748B',
                  margin: 0,
                }}>
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Quote */}
        <div style={{
          padding: '16px',
          background: 'rgba(255,255,255,0.04)',
          borderRadius: '12px',
          border: '1px solid rgba(255,255,255,0.06)',
        }}>
          <p style={{
            fontSize: '13px',
            color: '#94A3B8',
            lineHeight: '1.6',
            margin: '0 0 10px',
            fontStyle: 'italic',
          }}>
            "ColdE helped me land my first international
            client within a week of using it."
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366F1, #885CF6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '11px',
              color: 'white',
              fontWeight: '700',
            }}>S</div>
            <div>
              <p style={{
                fontSize: '12px',
                fontWeight: '600',
                color: '#F1F5F9',
                margin: 0,
              }}>Sarif</p>
              <p style={{
                fontSize: '11px',
                color: '#64748B',
                margin: 0,
              }}>Freelance Web Developer</p>
            </div>
          </div>
        </div>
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

          {/* Form Header */}
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{
              fontSize: '22px',
              fontWeight: '700',
              color: 'var(--foreground)',
              margin: '0 0 6px',
              letterSpacing: '-0.3px',
            }}>
              Welcome back
            </h1>
            <p style={{
              fontSize: '13px',
              color: 'var(--muted-foreground)',
              margin: 0,
            }}>
              Sign in to your ColdE account
            </p>
          </div>

          {/* Google Button */}
          <button
            onClick={handleGoogleLogin}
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
              flex: 1,
              height: '1px',
              background: 'var(--card-border)',
            }} />
            <span style={{
              fontSize: '12px',
              color: 'var(--muted-foreground)',
            }}>
              or
            </span>
            <div style={{
              flex: 1,
              height: '1px',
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
          <form onSubmit={handleLogin}>
            <div className="form-group">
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
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ paddingLeft: '40px', paddingRight: '40px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--muted-foreground)',
                    cursor: 'pointer',
                    display: 'flex',
                    padding: 0,
                  }}
                >
                  {showPassword ? <Icons.EyeOff /> : <Icons.Eye />}
                </button>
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
                marginTop: '4px',
              }}
            >
              {loading ? (
                <>
                  <div className="spinner"
                    style={{ width: '16px', height: '16px' }} />
                  Signing in...
                </>
              ) : 'Sign in'}
            </button>
          </form>

          {/* Signup Link */}
          <p style={{
            textAlign: 'center',
            marginTop: '20px',
            fontSize: '13px',
            color: 'var(--muted-foreground)',
          }}>
            Don't have an account?{' '}
            <Link href="/signup" style={{
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '600',
            }}>
              Sign up free
            </Link>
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