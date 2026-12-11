'use client'
import { googleMapsSearch } from '@/lib/recovery/policy.mjs'
import Link from 'next/link'
import { useEffect, useState } from 'react'
const places = '/api/finder/businesses',
  contacts = '/api/contacts'
const fields = ['email', 'business', 'country', 'source', 'kind']
async function api(url, method = 'GET', body) {
  const r = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Request failed.')
  return data
}
function Field({ name, label, required = true, ...props }) {
  return (
    <label>
      {label || name}
      <input className="input" name={name} required={required} {...props} />
    </label>
  )
}
export default function Discovery() {
  const [records, setRecords] = useState([]),
    [saved, setSaved] = useState([]),
    [people, setPeople] = useState([]),
    [msg, setMsg] = useState('Loading records…'),
    [busy, setBusy] = useState(false),
    [selected, setSelected] = useState(null)
  const [csv, setCsv] = useState(''),
    [businessCsv, setBusinessCsv] = useState(''),
    [search, setSearch] = useState('')
  const [morePeople, setMorePeople] = useState(false),
    [moreSaved, setMoreSaved] = useState(false)
  const [readErrors, setReadErrors] = useState({})
  const [nextSearch, setNextSearch] = useState(null)
  const [regions, setRegions] = useState([])
  const [websiteFilter, setWebsiteFilter] = useState('')
  const [contactBusiness, setContactBusiness] = useState(null)
  const [candidate, setCandidate] = useState(null)
  const [candidates, setCandidates] = useState([])
  async function refresh() {
    const [a, b] = await Promise.all([api(places), api(contacts)])
    setSaved(a.businesses)
    setMoreSaved(a.hasMore)
    setPeople(b.contacts)
    setMorePeople(b.hasMore)
    setReadErrors({})
  }
  useEffect(() => {
    let live = true
    api(places + '?regions=1').then(d => { if (live) setRegions(d.regions) })
      .catch(() => { if (live) setRegions(null) })
    Promise.allSettled([api(places), api(contacts)]).then(([a, b]) => {
      if (!live) return
      const errors = {}
      if (a.status === 'fulfilled') {
        setSaved(a.value.businesses)
        setMoreSaved(a.value.hasMore)
      } else errors.businesses = a.reason.message
      if (b.status === 'fulfilled') {
        setPeople(b.value.contacts)
        setMorePeople(b.value.hasMore)
      } else errors.contacts = b.reason.message
      setReadErrors(errors)
      setMsg('')
    })
    return () => {
      live = false
    }
  }, [])
  async function act(fn) {
    setBusy(true)
    try {
      setMsg((await fn()) || 'Saved.')
    } catch (e) {
      setMsg(e.message)
    } finally {
      setBusy(false)
    }
  }
  const submit = (fn) => (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    act(() => fn(f))
  }
  const update = async (method, body) => {
    const r = await api(contacts, method, body)
    await refresh()
    return r
  }
  return (
    <div className="workspace-view recovery-workspace">
      <header className="page-header">
        <h1 className="page-title">Discovery &amp; contacts</h1>
      </header>
      <p aria-live="polite" className="page-subtitle">
        {busy ? 'Working…' : msg}
      </p>
      <section className="card">
        <h2 className="section-title">Find businesses</h2>
        <p>{regions === null ? 'Regional coverage could not be loaded.' : regions.length
          ? 'Installed city-center extracts · ' + regions.map(r => r.city_key.replace(/\b\w/g, c => c.toUpperCase()) + ' (' + r.country + ')').join(', ')
          : 'No installed city-center extracts.'}</p>
        <form
          className="recovery-form"
          onSubmit={submit(async (f) => {
            setNextSearch(null)
            setWebsiteFilter('')
            setRecords([])
            const d = await api(places, 'POST', f)
            setRecords(d.businesses)
            if (d.nextCursor) setNextSearch({ ...f, provider: 'overture', cursor: d.nextCursor })
            const result = d.total
              ? d.total +
                ' businesses loaded. Save a business to review its contacts.'
              : 'No business matches in this search area.'
            return [result, d.notice].filter(Boolean).join(' ')
          })}
        >
          <label>
            Source
            <select className="input" name="provider">
              <option value="overture">Overture Maps</option>
              <option value="osm">OpenStreetMap</option>
            </select>
          </label>
          <label>
            Country
            <select className="input" name="country">
              {['US', 'GB', 'CA', 'AU', 'AE', 'NZ', 'DE', 'FR', 'SG', 'ZA'].map(
                (k) => (
                  <option key={k}>{k}</option>
                ),
              )}
            </select>
          </label>
          <Field name="city" label="City" list="discovery-cities" />
          <datalist id="discovery-cities">{regions?.map(r => <option key={r.country+r.city_key} value={r.city_key} />)}</datalist>
          <label>
            Category
            <select className="input" name="category">
              {[
                'Bakery',
                'Restaurant',
                'Cafe',
                'Dentist',
                'Gym',
                'Salon',
                'Florist',
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button className="btn-primary" disabled={busy}>
            Search
          </button>
        </form>
        {records.some(b => b.provider === 'Overture Maps') && (
          <p><a href="/data-licenses/Overture.txt" target="_blank" rel="noreferrer">Overture data sources and licenses</a></p>
        )}
        {records.length > 0 && <label>Website evidence on loaded pages
          <select className="input" value={websiteFilter} onChange={e => setWebsiteFilter(e.target.value)}>
            <option value="">All classifications</option>
            {Array.from(new Set(records.map(b => b.classification.status))).map(s => <option key={s} value={s}>{s.replaceAll('_',' ')}</option>)}
          </select>
        </label>}
        {records.filter(b => !websiteFilter || b.classification.status === websiteFilter).map((b) => (
          <p key={b.source_id}>
            <strong>{b.name}</strong> ·{' '}
            <a
              href={googleMapsSearch(b.name, b.city, b.country)}
              target="_blank"
              rel="noreferrer"
            >
              Check on Google Maps
            </a>{' '}
            · {b.classification.status.replaceAll('_', ' ')} ·{' '}
            {b.classification.confidence} · {b.attribution} · Source date{' '}
            {b.observed_at || 'unknown'}{' '}
            <button
              className="btn-secondary"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  await api(places, 'POST', { action: 'bookmark', record: b })
                  await refresh()
                })
              }
            >
              Bookmark
            </button>
          </p>
        ))}
        {nextSearch && <button className="btn-secondary" disabled={busy} onClick={() => act(async () => {
          const page = await api(places, 'POST', nextSearch)
          setRecords(previous => [...previous, ...page.businesses])
          setNextSearch(page.nextCursor ? { ...nextSearch, cursor: page.nextCursor } : null)
          return page.notice
        })}>Load more search results</button>}
      </section>
      <section className="card">
        <h2 className="section-title">Saved businesses</h2>
        <label>
          Filter records
          <input
            className="input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        {readErrors.businesses ? (
          <p role="alert">{readErrors.businesses}</p>
        ) : saved.length ? (
          saved
            .filter((b) =>
              (b.name + ' ' + b.city + ' ' + b.category)
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((b) => (
              <p key={b.id}>
                {b.name} · {b.city} · {b.provider} ·{' '}
                {b.classification.status.replaceAll('_', ' ')} ·{' '}
                {b.colde_contacts?.[0]?.count ?? 'unknown'} linked contacts
                {' '}<button className="btn-secondary" disabled={busy} onClick={() => act(async () => {
                  setSelected(null)
                  setCandidate(null)
                  setCandidates([])
                  setContactBusiness(b)
                  const d = await api('/api/finder/emails', 'POST', { businessId: b.id })
                  setCandidates(d.results)
                  document.getElementById('authorized-contacts')?.scrollIntoView({block:'start'})
                  return d.message
                })}>Review contacts</button>
              </p>
            ))
        ) : (
          <p>No saved businesses.</p>
        )}
        {moreSaved && (
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const d = await api(
                  places + '?page=' + Math.floor(saved.length / 50),
                )
                setSaved([...saved, ...d.businesses])
                setMoreSaved(d.hasMore)
                return 'Loaded another page.'
              })
            }
          >
            Load more businesses
          </button>
        )}
        <details>
          <summary>Add a business</summary>
          <form
            className="recovery-form"
            onSubmit={submit(async (f) => {
              await api(places, 'POST', { action: 'manual', record: f })
              await refresh()
            })}
          >
            {['name', 'country', 'city', 'category'].map((k) => (
              <Field key={k} name={k} />
            ))}
            <Field name="website" type="url" required={false} />
            <label>
              Website review
              <select className="input" name="reviewStatus">
                <option value="">Use listed URL evidence</option>
                <option value="website_unavailable">Website unavailable</option>
                <option value="no_website_found">
                  No independent website found
                </option>
              </select>
            </label>
            <Field
              name="reviewEvidence"
              label="Review evidence"
              required={false}
            />
            <button className="btn-secondary" disabled={busy}>
              Save business
            </button>
          </form>
        </details>
        <details>
          <summary>Import businesses from CSV</summary>
          <form
            className="recovery-form"
            onSubmit={submit(async (f) => {
              const d = await api(places, 'POST', {
                action: 'import',
                csv: businessCsv,
                mapping: f,
              })
              await refresh()
              return (
                d.added + ' businesses saved, ' + d.duplicates + ' duplicates.'
              )
            })}
          >
            <label>
              CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (f && f.size <= 128000) setBusinessCsv(await f.text())
                  else {
                    setBusinessCsv('')
                    setMsg('Choose a CSV under 128 KB.')
                  }
                }}
              />
            </label>
            {['name', 'country', 'city', 'category', 'source', 'website'].map(
              (k) => (
                <Field
                  key={k}
                  name={k}
                  label={k + ' column'}
                  defaultValue={k}
                />
              ),
            )}
            <button disabled={busy || !businessCsv} className="btn-secondary">
              Import businesses
            </button>
          </form>
        </details>
      </section>
      <section className="card">
        <h2 id="authorized-contacts" className="section-title">Authorized contacts</h2>
        {contactBusiness && !selected && <div>
          <p>{contactBusiness.name} · {candidates.length} provider candidates. Record permission separately before drafting.</p>
          {candidates.some(c => c.provider === 'Overture Maps') && (
            <p><a href="/data-licenses/Overture.txt" target="_blank" rel="noreferrer">Overture sources and notices</a></p>
          )}
          {candidates.map(c => <p key={c.email}>{c.email} · {c.kind} · {c.verification} · {c.source} · Source date {c.observedAt || 'unknown'}{' '}
            {c.license === 'CDLA-Permissive-2.0' && <a href="/data-licenses/CDLA-Permissive-2.0.txt" target="_blank" rel="noreferrer">Data license</a>}{' '}
            <button className="btn-secondary" type="button" onClick={() => setCandidate(c)}>Use for review</button></p>)}
          <button className="btn-secondary" type="button" onClick={() => { setContactBusiness(null); setCandidate(null); setCandidates([]) }}>Clear business selection</button>
        </div>}
        <form
          className="recovery-form"
          key={selected?.id || [contactBusiness?.id, candidate?.email].join('/')}
          onSubmit={submit(async (f) => {
            const edit = Boolean(selected)
            const result = await update(
              edit ? 'PATCH' : 'POST',
              edit ? { ...f, id: selected.id, action: 'correct' } : f,
            )
            setSelected(null)
            setContactBusiness(null)
            setCandidate(null)
            setCandidates([])
            return result.duplicates ? 'This address is already on file or suppressed after deletion.' : 'Contact saved for review.'
          })}
        >
          {fields
            .filter((k) => k !== 'kind')
            .map((k) => (
              <Field
                key={k}
                name={k}
                label={k === 'source' ? 'Authorized source' : k}
                defaultValue={selected?.[k] ?? ({business: contactBusiness?.name, country: contactBusiness?.country, email: candidate?.email, source: candidate?.source}[k] || '')}
              />
            ))}
          <label>
            Linked business
            <select
              className="input"
              name="businessId"
              defaultValue={selected ? selected.business_id || '' : contactBusiness?.id || ''}
            >
              <option value="">No saved business selected</option>
              {selected?.business_id &&
                !saved.some((b) => b.id === selected.business_id) && (
                  <option value={selected.business_id}>
                    {selected.business}
                  </option>
                )}
              {saved.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {b.city} · {b.country}
                </option>
              ))}
            </select>
          </label>
          <label>
            Contact type
            <select
              className="input"
              name="kind"
              defaultValue={selected?.kind || candidate?.kind || 'unknown'}
            >
              <option>unknown</option>
              <option>general</option>
              <option>individual</option>
            </select>
          </label>
          <button className="btn-secondary" disabled={busy}>
            {selected ? 'Save correction' : 'Add contact'}
          </button>
          {selected && (
            <button
              className="btn-secondary"
              type="button"
              onClick={() => setSelected(null)}
            >
              Cancel edit
            </button>
          )}
        </form>
        <details>
          <summary>Import CSV</summary>
          <form
            className="recovery-form"
            onSubmit={submit(async (f) => {
              const mapping = Object.fromEntries(
                fields.map((k) => [k, f[k] || k]),
              )
              const d = await update('POST', { csv, mapping })
              return d.added + ' imported, ' + d.duplicates + ' duplicates.'
            })}
          >
            <label>
              CSV file
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (file && file.size <= 128000) setCsv(await file.text())
                  else {
                    setCsv('')
                    setMsg('Choose a CSV under 128 KB.')
                  }
                }}
              />
            </label>
            {fields.map((k) => (
              <Field key={k} name={k} label={k + ' column'} defaultValue={k} />
            ))}
            <button disabled={busy || !csv} className="btn-secondary">
              Import for review
            </button>
          </form>
        </details>
        {readErrors.contacts ? (
          <p role="alert">{readErrors.contacts}</p>
        ) : people.length ? (
          people
            .filter((p) =>
              (p.business + ' ' + p.email)
                .toLowerCase()
                .includes(search.toLowerCase()),
            )
            .map((p) => (
              <details key={p.id}>
                <summary>
                  {p.business} · {p.email} ·{' '}
                  {p.reviewed_at ? 'Reviewed' : 'Needs review'}
                </summary>
                <p>
                  {p.country} · {p.kind} · Source {p.source} · Updated{' '}
                  {new Date(p.refreshed_at).toLocaleDateString()} · Email
                  verification unknown · {p.eligibility.replaceAll('_', ' ')}
                </p>
                {p.eligibility === 'eligible' && (
                  <Link href={'/dashboard/emails?contact=' + p.id}>
                    Draft for a campaign
                  </Link>
                )}
                <form
                  className="recovery-form"
                  onSubmit={submit(async (f) => {
                    await update('PATCH', {
                      id: p.id,
                      action: 'approve',
                      permission: f.permission,
                      relationshipConfirmed: f.relationship === 'on',
                    })
                    return 'Review recorded.'
                  })}
                >
                  <Field
                    name="permission"
                    label="Evidence of permission"
                    minLength={12}
                  />
                  <label>
                    <input type="checkbox" name="relationship" required />I
                    confirmed the business relationship and permission to
                    contact this address.
                  </label>
                  <button className="btn-secondary" disabled={busy}>
                    Approve contact
                  </button>
                </form>
                <button
                  className="btn-secondary"
                  onClick={() => setSelected(p)}
                >
                  Correct
                </button>{' '}
                <button
                  className="btn-secondary"
                  onClick={() =>
                    act(async () => {
                      await update('PATCH', { id: p.id, action: 'suppress' })
                    })
                  }
                >
                  Suppress
                </button>{' '}
                <button
                  className="btn-secondary"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Delete this contact and associated message history?',
                      )
                    )
                      act(async () => {
                        await update('DELETE', { id: p.id })
                      })
                  }}
                >
                  Delete
                </button>
              </details>
            ))
        ) : (
          <p>No contacts on file.</p>
        )}
        {morePeople && (
          <button
            className="btn-secondary"
            disabled={busy}
            onClick={() =>
              act(async () => {
                const d = await api(
                  contacts + '?page=' + Math.floor(people.length / 50),
                )
                setPeople([...people, ...d.contacts])
                setMorePeople(d.hasMore)
                return 'Loaded another page.'
              })
            }
          >
            Load more contacts
          </button>
        )}
      </section>
    </div>
  )
}
