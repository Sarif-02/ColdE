const weekdays = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
]
const formatters = new Map()
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/

export function evaluateSchedule(campaign, instant = new Date()) {
  if (campaign.status !== 'active') return { reason: 'campaign_inactive' }
  const {
    timezone,
    duration_start: first,
    duration_end: last,
    send_time_start: start,
    send_time_end: end,
  } = campaign
  if (!timezone) return { reason: 'timezone_missing' }
  let parts
  try {
    let formatter = formatters.get(timezone)
    if (!formatter) {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
      formatters.set(timezone, formatter)
    }
    parts = Object.fromEntries(
      formatter.formatToParts(instant).map((p) => [p.type, p.value]),
    )
  } catch {
    return { reason: 'timezone_invalid' }
  }
  const validDate = (value) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    new Date(value + 'T00:00Z').toJSON()?.slice(0, 10) === value
  if (!validDate(first) || (last && (!validDate(last) || last < first)))
    return { reason: 'date_range_invalid' }
  if (
    !clock.test(start) ||
    !clock.test(end) ||
    start.slice(0, 5) === end.slice(0, 5)
  )
    return { reason: 'window_invalid' }
  const localDate = [parts.year, parts.month, parts.day].join('-')
  const time = parts.hour + ':' + parts.minute
  const from = start.slice(0, 5),
    to = end.slice(0, 5)
  const overnight = from > to
  const anchor = new Date(localDate + 'T00:00Z')
  if (overnight && time < to) anchor.setUTCDate(anchor.getUTCDate() - 1)
  const day = anchor.toISOString().slice(0, 10)
  let reason = 'eligible'
  if (day < first) reason = 'before_start'
  else if (last && day > last) reason = 'after_end'
  else if (!campaign['send_' + weekdays[anchor.getUTCDay()]])
    reason = 'weekday_disabled'
  else if (overnight ? time < from && time >= to : time < from || time >= to)
    reason = 'outside_window'
  else if (!Number.isInteger(campaign.daily_limit) || campaign.daily_limit < 1)
    reason = 'daily_limit_invalid'
  return { reason, localDate, windowDate: day, time, timezone }
}

// The workflow wakes at :00 and :30 UTC. Actual execution depends on the scheduler and queue.
export function nextWindowTick(campaign, now = new Date()) {
  const first = evaluateSchedule(campaign, now)
  if (
    ![
      'eligible',
      'before_start',
      'outside_window',
      'weekday_disabled',
    ].includes(first.reason)
  )
    return null
  const interval = 1800000
  const start = Math.max(
    (Math.floor(now.getTime() / interval) + 1) * interval,
    new Date(campaign.duration_start + 'T00:00Z').getTime() - 86400000,
  )
  for (let n = 0; n < 480; n++) {
    const tick = new Date(start + n * interval),
      state = evaluateSchedule(campaign, tick)
    if (state.reason === 'eligible') return tick.toISOString()
    if (state.reason === 'after_end') return null
  }
  return null
}
