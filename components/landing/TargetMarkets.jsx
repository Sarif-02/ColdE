'use client'

import { useState } from 'react'
import { targetMarkets } from '@/lib/target-markets'
import styles from './TargetMarkets.module.css'

export default function TargetMarkets() {
  const [paused, setPaused] = useState(false)

  return (
    <section className={styles.strip} aria-labelledby="target-markets">
      <div className={styles.controls}>
        <h2 id="target-markets">Target markets</h2>
        <button type="button" onClick={() => setPaused(!paused)}
          aria-label={paused ? 'Resume scrolling countries' : 'Pause scrolling countries'}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={paused ? 'M4 2l9 6-9 6z' : 'M3 2h3v12H3zM10 2h3v12h-3z'} />
          </svg>
        </button>
      </div>
      <div className={styles.window}>
        <div className={styles.track} data-paused={paused}>
          {[false, true].map(copy => (
            <ul key={String(copy)} aria-hidden={copy || undefined}>
              {targetMarkets.map(country => <li key={country}>{country}</li>)}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
