import { countries, languages } from '@/lib/recovery/markets.mjs'
import { websiteFilters } from '@/lib/recovery/website.mjs'

export const manualDiscovery = {
  frequency: 'off',
  language: 'English',
  senderCountry: '',
  websiteStatus: 'opportunity',
}

export default function DiscoveryOptions({ value, onChange, filters = false }) {
  const select = (key, label, values) => (
    <label>
      {label}
      <select
        className="input"
        value={value[key]}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })}
      >
        {Object.entries(values).map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <>
      {select('frequency', 'Save matching Overture businesses', {
        off: 'Manual only',
        once: 'Once',
        weekly: 'Weekly',
        monthly: 'Monthly',
      })}
      {filters && select('websiteStatus', 'Opportunity filter', websiteFilters)}
      {select('language', 'Draft language', Object.fromEntries(languages.map((l) => [l, l])))}
      {select('senderCountry', 'Sender location', { '': 'Unspecified', ...countries })}
      <p>
        Automatic discovery saves each matching business for review. It never approves contacts
        or sends messages.
      </p>
    </>
  )
}
