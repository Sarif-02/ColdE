'use client'
import { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

// All available niches
const NICHES = [
  'Restaurant', 'Bakery', 'Cafe', 'Pizza Shop',
  'Dentist', 'Doctor', 'Physiotherapist', 'Optician',
  'Gym', 'Yoga Studio', 'Spa', 'Salon', 'Barber',
  'Lawyer', 'Accountant', 'Real Estate Agent',
  'Plumber', 'Electrician', 'Carpenter', 'Painter',
  'Florist', 'Boutique', 'Jewelry Store', 'Shoe Store',
  'Hotel', 'Guest House', 'Travel Agency',
  'Photographer', 'Videographer', 'Caterer',
  'Tailor', 'Mechanic', 'Car Wash', 'Pet Shop',
  'Furniture Store', 'Interior Designer', 'Architect',
]

// Target countries
const COUNTRIES = [
  { label: '🇺🇸 United States', value: 'United States' },
  { label: '🇬🇧 United Kingdom', value: 'United Kingdom' },
  { label: '🇨🇦 Canada', value: 'Canada' },
  { label: '🇦🇺 Australia', value: 'Australia' },
  { label: '🇳🇿 New Zealand', value: 'New Zealand' },
  { label: '🇩🇪 Germany', value: 'Germany' },
  { label: '🇫🇷 France', value: 'France' },
  { label: '🇦🇪 UAE', value: 'UAE' },
  { label: '🇸🇬 Singapore', value: 'Singapore' },
  { label: '🇿🇦 South Africa', value: 'South Africa' },
]

// Timezones
const TIMEZONES = [
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
  'Asia/Kolkata',
]

// Daily limit options
const LIMIT_OPTIONS = [1, 10, 20, 30, 50, 60, 70, 100]

// Duration options
const DURATION_OPTIONS = [
  { label: '1 Day', days: 1 },
  { label: '3 Days', days: 3 },
  { label: '1 Week', days: 7 },
  { label: '2 Weeks', days: 14 },
  { label: '1 Month', days: 30 },
  { label: '3 Months', days: 90 },
  { label: 'Ongoing', days: null },
]

export default function NewCampaignPage() {
  const { user, profile } = useAuth()
  const router = useRouter()

  // Step tracking — 6 steps total
  const [step, setStep] = useState(1)
  const totalSteps = 6

  // Step 1 — Target
  const [campaignName, setCampaignName] = useState('')
  const [niche, setNiche] = useState('')
  const [customNiche, setCustomNiche] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')

  // Step 2 — Briefing
  const [briefingWhy, setBriefingWhy] = useState('')
  const [briefingOffer, setBriefingOffer] = useState('')
  const [briefingInstructions, setBriefingInstructions] = useState('')
  const [mustInclude, setMustInclude] = useState('')
  const [mustNotInclude, setMustNotInclude] = useState('')

  // Step 3 — Email Type
  const [emailType, setEmailType] = useState('ai')
  const [manualTemplate, setManualTemplate] = useState('')
  const [manualSubject, setManualSubject] = useState('')

  // Step 4 — Portfolio Links
  const [portfolioLinks, setPortfolioLinks] = useState([])
  const [selectedLinks, setSelectedLinks] = useState([])

  // Step 5 — Schedule
  const [dailyLimit, setDailyLimit] = useState(10)
  const [customLimit, setCustomLimit] = useState('')
  const [selectedDuration, setSelectedDuration] = useState('1 Week')
  const [durationStart, setDurationStart] = useState(
    new Date().toISOString().split('T')[0]
  )
  const [durationEnd, setDurationEnd] = useState('')
  const [sendTimeStart, setSendTimeStart] = useState('09:00')
  const [sendTimeEnd, setSendTimeEnd] = useState('18:00')
  const [timezone, setTimezone] = useState('Europe/London')
  const [sendDays, setSendDays] = useState({
    monday: true,
    tuesday: true,
    wednesday: true,
    thursday: true,
    friday: true,
    saturday: false,
    sunday: false,
  })

  // Step 6 — Preview & Launch
  const [previewEmail, setPreviewEmail] = useState('')
  const [previewSubject, setPreviewSubject] = useState('')
  const [generating, setGenerating] = useState(false)
  const [launching, setLaunching] = useState(false)
  const [error, setError] = useState('')

  // Load portfolio links
  useEffect(() => {
    if (user) loadPortfolioLinks()
  }, [user])

  async function loadPortfolioLinks() {
    const supabase = createClient()
    const { data } = await supabase
      .from('portfolio_links')
      .select('*')
      .eq('user_id', user.id)

    setPortfolioLinks(data || [])
    // Auto select all links
    setSelectedLinks((data || []).map((l) => l.id))
  }

  // Toggle portfolio link selection
  function toggleLink(linkId) {
    setSelectedLinks((prev) =>
      prev.includes(linkId)
        ? prev.filter((id) => id !== linkId)
        : [...prev, linkId]
    )
  }

  // Toggle send day
  function toggleDay(day) {
    setSendDays((prev) => ({ ...prev, [day]: !prev[day] }))
  }

  // Calculate end date from duration
  function selectDuration(option) {
    setSelectedDuration(option.label)
    if (option.days) {
      const end = new Date()
      end.setDate(end.getDate() + option.days)
      setDurationEnd(end.toISOString().split('T')[0])
    } else {
      setDurationEnd('')
    }
  }

  // Get final daily limit
  function getFinalLimit() {
    if (customLimit && parseInt(customLimit) > 0) {
      return Math.min(parseInt(customLimit), 150)
    }
    return dailyLimit
  }

  // Generate preview email
  async function generatePreview() {
    setGenerating(true)
    setError('')

    try {
      const selectedPortfolioData = portfolioLinks
        .filter((l) => selectedLinks.includes(l.id))
        .map((l) => l.ai_summary)
        .filter(Boolean)
        .join('\n')

      const response = await fetch('/api/writer/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          niche: niche || customNiche,
          country,
          city,
          briefingWhy,
          briefingOffer,
          briefingInstructions,
          mustInclude,
          mustNotInclude,
          portfolioSummary: selectedPortfolioData,
          senderName: profile?.full_name || 'Sarif',
          agencyName: profile?.agency_name || 'ColdE',
          emailType,
          manualTemplate,
          manualSubject,
          isPreview: true,
        }),
      })

      const data = await response.json()
      if (data.subject) setPreviewSubject(data.subject)
      if (data.body) setPreviewEmail(data.body)
    } catch (err) {
      setError('Failed to generate preview. Check your Gemini API key.')
    }

    setGenerating(false)
  }

  // Launch campaign
  async function launchCampaign() {
    setLaunching(true)
    setError('')

    const supabase = createClient()

    const { error } = await supabase
      .from('campaigns')
      .insert({
        user_id: user.id,
        name: campaignName ||
          `${niche || customNiche} — ${country}`,
        niche: niche || customNiche,
        country,
        city,
        email_type: emailType,
        manual_template: emailType === 'manual'
          ? manualTemplate
          : null,
        briefing_why: briefingWhy,
        briefing_offer: briefingOffer,
        briefing_instructions: briefingInstructions,
        must_include: mustInclude,
        must_not_include: mustNotInclude,
        daily_limit: getFinalLimit(),
        duration_start: durationStart,
        duration_end: durationEnd || null,
        send_time_start: sendTimeStart,
        send_time_end: sendTimeEnd,
        timezone,
        send_monday: sendDays.monday,
        send_tuesday: sendDays.tuesday,
        send_wednesday: sendDays.wednesday,
        send_thursday: sendDays.thursday,
        send_friday: sendDays.friday,
        send_saturday: sendDays.saturday,
        send_sunday: sendDays.sunday,
        status: 'active',
        emails_sent_today: 0,
      })

    if (error) {
      setError('Failed to create campaign. Try again.')
      setLaunching(false)
      return
    }

    // Success — go to campaigns list
    router.push('/dashboard/campaigns')
  }

  // Validate current step before proceeding
  function validateStep() {
    if (step === 1) {
      if (!niche && !customNiche) {
        setError('Please select or enter a niche')
        return false
      }
      if (!country) {
        setError('Please select a target country')
        return false
      }
    }
    if (step === 2) {
      if (!briefingWhy) {
        setError('Please explain why you are contacting them')
        return false
      }
      if (!briefingOffer) {
        setError('Please explain what you are offering')
        return false
      }
    }
    if (step === 3 && emailType === 'manual') {
      if (!manualTemplate) {
        setError('Please write your email template')
        return false
      }
      if (!manualSubject) {
        setError('Please write your email subject line')
        return false
      }
    }
    setError('')
    return true
  }

  function nextStep() {
    if (!validateStep()) return
    if (step === 5) generatePreview()
    setStep((s) => Math.min(s + 1, totalSteps))
    window.scrollTo(0, 0)
  }

  function prevStep() {
    setError('')
    setStep((s) => Math.max(s - 1, 1))
    window.scrollTo(0, 0)
  }

  // Step labels
  const stepLabels = [
    'Target',
    'Briefing',
    'Email Type',
    'Portfolio',
    'Schedule',
    'Preview',
  ]

  return (
    <div className="animate-fade-in">

      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">Create New Campaign</h1>
        <p className="page-subtitle">
          Set up your automated outreach in 6 simple steps
        </p>
      </div>

      {/* Progress Steps */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        marginBottom: '32px',
        overflowX: 'auto',
        paddingBottom: '4px',
      }}>
        {stepLabels.map((label, index) => {
          const stepNum = index + 1
          const isActive = stepNum === step
          const isDone = stepNum < step
          return (
            <div key={label} style={{
              display: 'flex',
              alignItems: 'center',
            }}>
              {/* Step Circle */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
              }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: isDone
                    ? 'var(--success)'
                    : isActive
                      ? 'var(--primary)'
                      : 'var(--muted)',
                  color: isDone || isActive ? 'white' : 'var(--muted-foreground)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '13px',
                  fontWeight: '700',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                }}>
                  {isDone ? '✓' : stepNum}
                </div>
                <span style={{
                  fontSize: '11px',
                  color: isActive
                    ? 'var(--primary)'
                    : 'var(--muted-foreground)',
                  fontWeight: isActive ? '600' : '400',
                  whiteSpace: 'nowrap',
                }}>
                  {label}
                </span>
              </div>

              {/* Connector Line */}
              {index < stepLabels.length - 1 && (
                <div style={{
                  height: '2px',
                  width: '40px',
                  backgroundColor: isDone
                    ? 'var(--success)'
                    : 'var(--muted)',
                  margin: '0 4px',
                  marginBottom: '18px',
                  flexShrink: 0,
                  transition: 'background-color 0.2s ease',
                }} />
              )}
            </div>
          )
        })}
      </div>

      {/* Step Content */}
      <div className="card" style={{ marginBottom: '24px' }}>

        {/* Error Message */}
        {error && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            color: 'var(--destructive)',
            fontSize: '13px',
            marginBottom: '20px',
          }}>
            {error}
          </div>
        )}

        {/* ==================== */}
        {/* STEP 1 — TARGET      */}
        {/* ==================== */}
        {step === 1 && (
          <div>
            <h2 style={{
              fontSize: '18px',
              fontWeight: '700',
              marginBottom: '6px',
              color: 'var(--foreground)',
            }}>
              🎯 Who are you targeting?
            </h2>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
              marginBottom: '24px',
            }}>
              Choose the type of business and location
              you want to reach
            </p>

            {/* Campaign Name */}
            <div className="form-group">
              <label className="label">
                Campaign Name
                <span className="label-optional">(optional)</span>
              </label>
              <input
                className="input"
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. UK Restaurants March 2026"
              />
            </div>

            {/* Niche Selection */}
            <div className="form-group">
              <label className="label">Business Niche</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '12px',
              }}>
                {NICHES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setNiche(n)
                      setCustomNiche('')
                    }}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '999px',
                      border: niche === n
                        ? '2px solid var(--primary)'
                        : '1px solid var(--border)',
                      backgroundColor: niche === n
                        ? 'rgba(108,71,255,0.1)'
                        : 'var(--secondary)',
                      color: niche === n
                        ? 'var(--primary)'
                        : 'var(--muted-foreground)',
                      fontSize: '13px',
                      fontWeight: niche === n ? '600' : '400',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <input
                className="input"
                type="text"
                value={customNiche}
                onChange={(e) => {
                  setCustomNiche(e.target.value)
                  setNiche('')
                }}
                placeholder="Or type a custom niche..."
              />
            </div>

            {/* Country */}
            <div className="form-group">
              <label className="label">Target Country</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
              }}>
                {COUNTRIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCountry(c.value)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: country === c.value
                        ? '2px solid var(--primary)'
                        : '1px solid var(--border)',
                      backgroundColor: country === c.value
                        ? 'rgba(108,71,255,0.1)'
                        : 'var(--secondary)',
                      color: country === c.value
                        ? 'var(--primary)'
                        : 'var(--muted-foreground)',
                      fontSize: '13px',
                      fontWeight: country === c.value ? '600' : '400',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* City */}
            <div className="form-group">
              <label className="label">
                City
                <span className="label-optional">(optional — leave blank for whole country)</span>
              </label>
              <input
                className="input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. London, Manchester, New York..."
              />
            </div>
          </div>
        )}

        {/* ==================== */}
        {/* STEP 2 — BRIEFING    */}
        {/* ==================== */}
        {step === 2 && (
          <div>
            <h2 style={{
              fontSize: '18px',
              fontWeight: '700',
              marginBottom: '6px',
              color: 'var(--foreground)',
            }}>
              📋 Brief the AI
            </h2>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
              marginBottom: '24px',
            }}>
              Tell AI why you're reaching out and what
              you're offering. More detail = better emails.
            </p>

            {/* Why contacting */}
            <div className="form-group">
              <label className="label">
                Why are you contacting them?
              </label>
              <textarea
                className="textarea"
                value={briefingWhy}
                onChange={(e) => setBriefingWhy(e.target.value)}
                placeholder="e.g. They have no website and are losing customers to competitors who have an online presence. People search online before visiting any business."
                rows={3}
              />
            </div>

            {/* What offering */}
            <div className="form-group">
              <label className="label">
                What are you offering?
              </label>
              <textarea
                className="textarea"
                value={briefingOffer}
                onChange={(e) => setBriefingOffer(e.target.value)}
                placeholder="e.g. A professional website starting from $299. Includes mobile design, contact form, Google Maps, and free logo. Delivered in 5 days."
                rows={3}
              />
            </div>

            {/* Special instructions */}
            <div className="form-group">
              <label className="label">
                Special instructions for AI
                <span className="label-optional">(optional)</span>
              </label>
              <textarea
                className="textarea"
                value={briefingInstructions}
                onChange={(e) => setBriefingInstructions(e.target.value)}
                placeholder="e.g. Keep the email short — max 5 lines. Be friendly and casual. End with a question to encourage reply."
                rows={2}
              />
            </div>

            <hr className="divider" />

            {/* Must Include */}
            <div className="form-group">
              <label className="label" style={{ color: 'var(--success)' }}>
                ✅ Must Include
                <span className="label-optional">(optional)</span>
              </label>
              <p style={{
                fontSize: '12px',
                color: 'var(--muted-foreground)',
                marginBottom: '8px',
              }}>
                Things AI must always mention in the email
              </p>
              <textarea
                className="textarea"
                value={mustInclude}
                onChange={(e) => setMustInclude(e.target.value)}
                placeholder="e.g. Always mention the free mockup offer. Always include my portfolio link. Always mention 5 day delivery guarantee."
                rows={2}
                style={{ borderColor: 'rgba(34,197,94,0.3)' }}
              />
            </div>

            {/* Must NOT Include */}
            <div className="form-group">
              <label className="label" style={{
                color: 'var(--destructive)',
              }}>
                ❌ Must NOT Include
                <span className="label-optional">(optional)</span>
              </label>
              <p style={{
                fontSize: '12px',
                color: 'var(--muted-foreground)',
                marginBottom: '8px',
              }}>
                Things AI must never say in the email
              </p>
              <textarea
                className="textarea"
                value={mustNotInclude}
                onChange={(e) => setMustNotInclude(e.target.value)}
                placeholder="e.g. Don't mention pricing. Don't use the word cheap. Don't compare to competitors by name."
                rows={2}
                style={{ borderColor: 'rgba(239,68,68,0.3)' }}
              />
            </div>
          </div>
        )}

        {/* ===================== */}
        {/* STEP 3 — EMAIL TYPE   */}
        {/* ===================== */}
        {step === 3 && (
          <div>
            <h2 style={{
              fontSize: '18px',
              fontWeight: '700',
              marginBottom: '6px',
              color: 'var(--foreground)',
            }}>
              ✉️ Choose Email Type
            </h2>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
              marginBottom: '24px',
            }}>
              AI Custom writes a unique email for every
              business. Manual Template sends the same
              email to everyone.
            </p>

            {/* Type Selector */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
              marginBottom: '24px',
            }}>
              {[
                {
                  id: 'ai',
                  icon: '🤖',
                  title: 'AI Custom Email',
                  desc: 'Unique personalized email for every business. Higher reply rate.',
                },
                {
                  id: 'manual',
                  icon: '✍️',
                  title: 'Manual Template',
                  desc: 'Same email sent to everyone. You write it exactly as you want.',
                },
              ].map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => setEmailType(type.id)}
                  style={{
                    padding: '16px',
                    borderRadius: '12px',
                    border: emailType === type.id
                      ? '2px solid var(--primary)'
                      : '1px solid var(--border)',
                    backgroundColor: emailType === type.id
                      ? 'rgba(108,71,255,0.05)'
                      : 'var(--secondary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{
                    fontSize: '24px',
                    marginBottom: '8px',
                  }}>
                    {type.icon}
                  </div>
                  <p style={{
                    fontSize: '14px',
                    fontWeight: '700',
                    color: 'var(--foreground)',
                    margin: '0 0 4px',
                  }}>
                    {type.title}
                  </p>
                  <p style={{
                    fontSize: '12px',
                    color: 'var(--muted-foreground)',
                    margin: 0,
                    lineHeight: '1.5',
                  }}>
                    {type.desc}
                  </p>
                </button>
              ))}
            </div>

            {/* Manual Template Fields */}
            {emailType === 'manual' && (
              <div>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(108,71,255,0.05)',
                  border: '1px solid rgba(108,71,255,0.1)',
                  marginBottom: '20px',
                  fontSize: '13px',
                  color: 'var(--muted-foreground)',
                  lineHeight: '1.6',
                }}>
                  💡 Use these variables — they get replaced automatically:
                  <br />
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{business_name}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{city}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{niche}}'}
                  </code>{' '}
                  <code style={{ color: 'var(--primary)' }}>
                    {'{{owner_name}}'}
                  </code>
                </div>

                <div className="form-group">
                  <label className="label">Email Subject Line</label>
                  <input
                    className="input"
                    type="text"
                    value={manualSubject}
                    onChange={(e) => setManualSubject(e.target.value)}
                    placeholder="e.g. Quick question about {{business_name}}"
                  />
                </div>

                <div className="form-group">
                  <label className="label">Email Body</label>
                  <textarea
                    className="textarea"
                    value={manualTemplate}
                    onChange={(e) => setManualTemplate(e.target.value)}
                    placeholder={`Hi {{owner_name}},\n\nI came across {{business_name}} in {{city}} and noticed you don't have a website yet...\n\nBest,\nSarif`}
                    rows={8}
                  />
                </div>
              </div>
            )}

            {/* AI Email — show confirmation */}
            {emailType === 'ai' && (
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                backgroundColor: 'rgba(34,197,94,0.05)',
                border: '1px solid rgba(34,197,94,0.2)',
              }}>
                <p style={{
                  fontSize: '14px',
                  color: 'var(--foreground)',
                  fontWeight: '600',
                  margin: '0 0 4px',
                }}>
                  ✅ AI Custom Email Selected
                </p>
                <p style={{
                  fontSize: '13px',
                  color: 'var(--muted-foreground)',
                  margin: 0,
                  lineHeight: '1.5',
                }}>
                  Gemini AI will read your briefing and write a
                  completely unique personalized email for each
                  business it finds. You'll see a preview in Step 6.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ====================== */}
        {/* STEP 4 — PORTFOLIO     */}
        {/* ====================== */}
        {step === 4 && (
          <div>
            <h2 style={{
              fontSize: '18px',
              fontWeight: '700',
              marginBottom: '6px',
              color: 'var(--foreground)',
            }}>
              🔗 Select Portfolio Links
            </h2>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
              marginBottom: '24px',
            }}>
              AI will reference these links when writing emails.
              Select the most relevant ones for this campaign.
            </p>

            {portfolioLinks.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '32px',
                backgroundColor: 'var(--muted)',
                borderRadius: '12px',
              }}>
                <div style={{ fontSize: '32px', marginBottom: '8px' }}>
                  🔗
                </div>
                <p style={{
                  color: 'var(--muted-foreground)',
                  fontSize: '14px',
                  marginBottom: '16px',
                }}>
                  No portfolio links added yet.
                  You can add them in Portfolio section.
                </p>
                <p style={{
                  color: 'var(--muted-foreground)',
                  fontSize: '13px',
                }}>
                  You can continue without links —
                  AI will use your briefing only.
                </p>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}>
                {portfolioLinks.map((link) => (
                  <div
                    key={link.id}
                    onClick={() => toggleLink(link.id)}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      border: selectedLinks.includes(link.id)
                        ? '2px solid var(--primary)'
                        : '1px solid var(--border)',
                      backgroundColor: selectedLinks.includes(link.id)
                        ? 'rgba(108,71,255,0.05)'
                        : 'var(--secondary)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      gap: '12px',
                      alignItems: 'flex-start',
                    }}
                  >
                    {/* Checkbox */}
                    <div style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '4px',
                      border: selectedLinks.includes(link.id)
                        ? '2px solid var(--primary)'
                        : '2px solid var(--border)',
                      backgroundColor: selectedLinks.includes(link.id)
                        ? 'var(--primary)'
                        : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}>
                      {selectedLinks.includes(link.id) && (
                        <span style={{
                          color: 'white',
                          fontSize: '12px',
                        }}>
                          ✓
                        </span>
                      )}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '4px',
                      }}>
                        <span className="badge badge-purple">
                          {link.label}
                        </span>
                        <span style={{
                          fontSize: '13px',
                          color: 'var(--primary)',
                        }}>
                          {link.url}
                        </span>
                      </div>
                      {link.ai_summary && (
                        <p style={{
                          fontSize: '12px',
                          color: 'var(--muted-foreground)',
                          margin: 0,
                          lineHeight: '1.5',
                        }}>
                          {link.ai_summary}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== */}
        {/* STEP 5 — SCHEDULE    */}
        {/* ==================== */}
        {step === 5 && (
          <div>
            <h2 style={{
              fontSize: '18px',
              fontWeight: '700',
              marginBottom: '6px',
              color: 'var(--foreground)',
            }}>
              ⏰ Set Your Schedule
            </h2>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
              marginBottom: '24px',
            }}>
              Control when and how many emails are sent
            </p>

            {/* Daily Limit */}
            <div className="form-group">
              <label className="label">Daily Email Limit</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '12px',
              }}>
                {LIMIT_OPTIONS.map((limit) => (
                  <button
                    key={limit}
                    type="button"
                    onClick={() => {
                      setDailyLimit(limit)
                      setCustomLimit('')
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: dailyLimit === limit && !customLimit
                        ? '2px solid var(--primary)'
                        : '1px solid var(--border)',
                      backgroundColor: dailyLimit === limit && !customLimit
                        ? 'rgba(108,71,255,0.1)'
                        : 'var(--secondary)',
                      color: dailyLimit === limit && !customLimit
                        ? 'var(--primary)'
                        : 'var(--muted-foreground)',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {limit}
                  </button>
                ))}
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <input
                  className="input"
                  type="number"
                  value={customLimit}
                  onChange={(e) => {
                    setCustomLimit(e.target.value)
                    setDailyLimit(0)
                  }}
                  placeholder="Custom limit (max 150)"
                  min="1"
                  max="150"
                  style={{ maxWidth: '200px' }}
                />
                <span style={{
                  fontSize: '13px',
                  color: 'var(--muted-foreground)',
                }}>
                  emails/day (max 150)
                </span>
              </div>
              {/* Warning for high limits */}
              {getFinalLimit() > 50 && (
                <div style={{
                  marginTop: '8px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(245,158,11,0.1)',
                  border: '1px solid rgba(245,158,11,0.2)',
                  fontSize: '12px',
                  color: 'var(--warning)',
                }}>
                  ⚠️ Sending more than 50 emails/day on a new
                  email account may trigger spam filters.
                  We recommend starting with 10-20/day.
                </div>
              )}
            </div>

            {/* Duration */}
            <div className="form-group">
              <label className="label">Campaign Duration</label>
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '12px',
              }}>
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => selectDuration(opt)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: selectedDuration === opt.label
                        ? '2px solid var(--primary)'
                        : '1px solid var(--border)',
                      backgroundColor: selectedDuration === opt.label
                        ? 'rgba(108,71,255,0.1)'
                        : 'var(--secondary)',
                      color: selectedDuration === opt.label
                        ? 'var(--primary)'
                        : 'var(--muted-foreground)',
                      fontSize: '13px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Custom Date Range */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
              }}>
                <div>
                  <label className="label" style={{ fontSize: '12px' }}>
                    Start Date
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={durationStart}
                    onChange={(e) => setDurationStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" style={{ fontSize: '12px' }}>
                    End Date
                    <span className="label-optional">
                      (empty = ongoing)
                    </span>
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={durationEnd}
                    onChange={(e) => setDurationEnd(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Send Time Window */}
            <div className="form-group">
              <label className="label">Send Time Window</label>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                marginBottom: '12px',
              }}>
                <div>
                  <label className="label" style={{ fontSize: '12px' }}>
                    From
                  </label>
                  <input
                    className="input"
                    type="time"
                    value={sendTimeStart}
                    onChange={(e) => setSendTimeStart(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" style={{ fontSize: '12px' }}>
                    To
                  </label>
                  <input
                    className="input"
                    type="time"
                    value={sendTimeEnd}
                    onChange={(e) => setSendTimeEnd(e.target.value)}
                  />
                </div>
              </div>

              {/* Timezone */}
              <select
                className="input"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>

            {/* Days of Week */}
            <div className="form-group">
              <label className="label">Send on these days</label>
              <div style={{
                display: 'flex',
                gap: '8px',
                flexWrap: 'wrap',
              }}>
                {Object.entries(sendDays).map(([day, active]) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: active
                        ? '2px solid var(--primary)'
                        : '1px solid var(--border)',
                      backgroundColor: active
                        ? 'rgba(108,71,255,0.1)'
                        : 'var(--secondary)',
                      color: active
                        ? 'var(--primary)'
                        : 'var(--muted-foreground)',
                      fontSize: '13px',
                      fontWeight: active ? '600' : '400',
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary Box */}
            <div style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'rgba(108,71,255,0.05)',
              border: '1px solid rgba(108,71,255,0.1)',
            }}>
              <p style={{
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--foreground)',
                marginBottom: '8px',
              }}>
                📊 Campaign Summary
              </p>
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                fontSize: '13px',
                color: 'var(--muted-foreground)',
              }}>
                <span>
                  📧 {getFinalLimit()} emails/day
                </span>
                <span>
                  ⏰ {sendTimeStart} — {sendTimeEnd} ({timezone})
                </span>
                <span>
                  📅 {selectedDuration}
                  {durationEnd
                    ? ` (until ${new Date(durationEnd).toLocaleDateString()})`
                    : ' (ongoing)'}
                </span>
                <span>
                  📆 {Object.entries(sendDays)
                    .filter(([, v]) => v)
                    .map(([d]) => d.slice(0, 3))
                    .join(', ')}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ==================== */}
        {/* STEP 6 — PREVIEW     */}
        {/* ==================== */}
        {step === 6 && (
          <div>
            <h2 style={{
              fontSize: '18px',
              fontWeight: '700',
              marginBottom: '6px',
              color: 'var(--foreground)',
            }}>
              👁️ Preview & Launch
            </h2>
            <p style={{
              color: 'var(--muted-foreground)',
              fontSize: '14px',
              marginBottom: '24px',
            }}>
              Review a sample email before launching
              your campaign
            </p>

            {/* Email Preview */}
            <div style={{
              border: '1px solid var(--border)',
              borderRadius: '12px',
              overflow: 'hidden',
              marginBottom: '24px',
            }}>
              {/* Email Header */}
              <div style={{
                padding: '16px',
                backgroundColor: 'var(--muted)',
                borderBottom: '1px solid var(--border)',
              }}>
                <div style={{
                  fontSize: '12px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '4px',
                }}>
                  From: {profile?.sender_email || 'your@email.com'}
                </div>
                <div style={{
                  fontSize: '12px',
                  color: 'var(--muted-foreground)',
                  marginBottom: '4px',
                }}>
                  To: sample@{(niche || 'business').toLowerCase()
                    .replace(/\s/g, '')}.com
                </div>
                <div style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'var(--foreground)',
                }}>
                  Subject: {previewSubject || 'Generating...'}
                </div>
              </div>

              {/* Email Body */}
              <div style={{ padding: '20px' }}>
                {generating ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    color: 'var(--muted-foreground)',
                    fontSize: '14px',
                  }}>
                    <div className="spinner"
                      style={{ width: '20px', height: '20px' }} />
                    AI is writing your sample email...
                  </div>
                ) : previewEmail ? (
                  <pre style={{
                    fontFamily: 'inherit',
                    fontSize: '14px',
                    color: 'var(--foreground)',
                    lineHeight: '1.7',
                    whiteSpace: 'pre-wrap',
                    margin: 0,
                  }}>
                    {previewEmail}
                  </pre>
                ) : (
                  <p style={{
                    color: 'var(--muted-foreground)',
                    fontSize: '14px',
                  }}>
                    No preview generated yet
                  </p>
                )}
              </div>
            </div>

            {/* Regenerate Button */}
            <button
              onClick={generatePreview}
              disabled={generating}
              className="btn-secondary"
              style={{ marginBottom: '16px' }}
            >
              🔄 Regenerate Preview
            </button>

            {/* Campaign Summary */}
            <div style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'var(--muted)',
              marginBottom: '24px',
              fontSize: '13px',
              color: 'var(--muted-foreground)',
              lineHeight: '1.8',
            }}>
              <p style={{
                fontWeight: '700',
                color: 'var(--foreground)',
                marginBottom: '8px',
              }}>
                📋 Campaign Summary
              </p>
              <div>🏪 Niche: {niche || customNiche}</div>
              <div>🌍 Country: {country}
                {city ? `, ${city}` : ''}
              </div>
              <div>✉️ Email Type: {emailType === 'ai'
                ? 'AI Custom'
                : 'Manual Template'}
              </div>
              <div>📧 Daily Limit: {getFinalLimit()} emails</div>
              <div>⏰ Time: {sendTimeStart} — {sendTimeEnd}</div>
              <div>📅 Duration: {selectedDuration}</div>
            </div>

            {error && (
              <div style={{
                padding: '12px 16px',
                borderRadius: '8px',
                backgroundColor: 'rgba(239,68,68,0.1)',
                color: 'var(--destructive)',
                fontSize: '13px',
                marginBottom: '16px',
              }}>
                {error}
              </div>
            )}

            {/* Launch Button */}
            <button
              onClick={launchCampaign}
              disabled={launching || generating}
              className="btn-primary"
              style={{
                width: '100%',
                justifyContent: 'center',
                padding: '14px',
                fontSize: '15px',
              }}
            >
              {launching ? (
                <>
                  <div className="spinner"
                    style={{ width: '18px', height: '18px' }} />
                  Launching Campaign...
                </>
              ) : (
                '🚀 Launch Campaign'
              )}
            </button>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <button
          onClick={prevStep}
          disabled={step === 1}
          className="btn-secondary"
          style={{ opacity: step === 1 ? 0.4 : 1 }}
        >
          ← Previous
        </button>

        <span style={{
          fontSize: '13px',
          color: 'var(--muted-foreground)',
        }}>
          Step {step} of {totalSteps}
        </span>

        {step < totalSteps && (
          <button
            onClick={nextStep}
            className="btn-primary"
          >
            Next →
          </button>
        )}

        {step === totalSteps && (
          <div style={{ width: '80px' }} />
        )}
      </div>
    </div>
  )
}