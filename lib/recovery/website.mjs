const social = [
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'tiktok.com',
  'x.com',
  'twitter.com',
  'youtube.com',
  'threads.net',
  'threads.com',
  'pinterest.com',
  'fb.com',
  'fb.me',
]
const directory = [
  'yelp.com',
  'tripadvisor.com',
  'booking.com',
  'linktr.ee',
  'google.com',
  'maps.app.goo.gl',
  'yelp.co.uk',
  'tripadvisor.co.uk',
  'tripadvisor.ca',
  'tripadvisor.com.au',
  'opentable.com',
  'opentable.co.uk',
  'doordash.com',
  'ubereats.com',
  'deliveroo.co.uk',
  'just-eat.co.uk',
  'thefork.com',
  'fresha.com',
  'booksy.com',
  'yellowpages.com',
  'yell.com',
]
const shorteners = ['bit.ly','tinyurl.com','t.co','goo.gl','ow.ly','buff.ly','lnkd.in']
export function classifyWebsite(values, review) {
  const evidence = []
  for (const value of values.filter(Boolean)) {
    try {
      const url = new URL(value)
      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password
      )
        continue
      const matches = (names) =>
        names.some((n) => url.hostname === n || url.hostname.endsWith('.' + n))
      evidence.push({
        url: url.href,
        type: matches(social)
          ? 'social'
          : matches(directory)
            ? 'listing'
            : matches(shorteners)
              ? 'unknown'
              : 'website',
      })
    } catch {
      /* Malformed provider URL supplies no evidence. */
    }
  }
  if (
    review?.source &&
    ['website_unavailable', 'no_website_found'].includes(review.status)
  ) {
    return {
      status: review.status,
      evidence: [...evidence, { source: review.source }],
      confidence: 'reviewed',
    }
  }
  const status = evidence.some((e) => e.type === 'website')
    ? 'independent_website'
    : evidence.some((e) => e.type === 'unknown') ||
        (evidence.some((e) => e.type === 'listing') && evidence.some((e) => e.type === 'social'))
      ? 'unconfirmed'
      : evidence.some((e) => e.type === 'listing')
        ? 'third_party_listing_only'
        : evidence.length
          ? 'social_media_only'
          : 'unconfirmed'
  return {
    status,
    evidence,
    confidence: evidence.length ? 'provider_reported' : 'unknown',
  }
}
