export function googleMapsSearch(name, city, country) {
  const url = new URL('https://www.google.com/maps/search/')
  url.search = new URLSearchParams({
    api: '1',
    query: [name, city, country].filter(Boolean).join(', '),
  })
  return url.href
}
