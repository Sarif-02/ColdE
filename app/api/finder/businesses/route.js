// it's for openStreetMap

import { createClient } from '@/lib/supabase/server'
// just to check error ---------------------------------1
// console.log("BUSINESSES ROUTE FILE LOADED")

// Convert niche name to OpenStreetMap amenity/shop tag
function nicheToOSMTag(niche) {
  const map = {
    'Restaurant': { key: 'amenity', value: 'restaurant' },
    'Bakery': { key: 'shop', value: 'bakery' },
    'Cafe': { key: 'amenity', value: 'cafe' },
    'Pizza Shop': { key: 'amenity', value: 'restaurant' },
    'Dentist': { key: 'amenity', value: 'dentist' },
    'Doctor': { key: 'amenity', value: 'doctors' },
    'Physiotherapist': { key: 'amenity', value: 'physiotherapist' },
    'Optician': { key: 'shop', value: 'optician' },
    'Gym': { key: 'leisure', value: 'fitness_centre' },
    'Yoga Studio': { key: 'sport', value: 'yoga' },
    'Spa': { key: 'leisure', value: 'spa' },
    'Salon': { key: 'shop', value: 'hairdresser' },
    'Barber': { key: 'shop', value: 'hairdresser' },
    'Lawyer': { key: 'amenity', value: 'lawyers' },
    'Accountant': { key: 'office', value: 'accountant' },
    'Real Estate Agent': { key: 'office', value: 'estate_agent' },
    'Plumber': { key: 'craft', value: 'plumber' },
    'Electrician': { key: 'craft', value: 'electrician' },
    'Carpenter': { key: 'craft', value: 'carpenter' },
    'Painter': { key: 'craft', value: 'painter' },
    'Florist': { key: 'shop', value: 'florist' },
    'Boutique': { key: 'shop', value: 'clothes' },
    'Jewelry Store': { key: 'shop', value: 'jewelry' },
    'Shoe Store': { key: 'shop', value: 'shoes' },
    'Hotel': { key: 'tourism', value: 'hotel' },
    'Guest House': { key: 'tourism', value: 'guest_house' },
    'Travel Agency': { key: 'shop', value: 'travel_agency' },
    'Photographer': { key: 'craft', value: 'photographer' },
    'Caterer': { key: 'amenity', value: 'restaurant' },
    'Tailor': { key: 'shop', value: 'tailor' },
    'Mechanic': { key: 'shop', value: 'car_repair' },
    'Car Wash': { key: 'amenity', value: 'car_wash' },
    'Pet Shop': { key: 'shop', value: 'pet' },
    'Furniture Store': { key: 'shop', value: 'furniture' },
    'Interior Designer': { key: 'office', value: 'interior_design' },
    'Architect': { key: 'office', value: 'architect' },
  }
  return map[niche] || { key: 'amenity', value: 'restaurant' }
}

// Get city coordinates using Nominatim
async function getCityCoordinates(city, country) {
  try {
    const query = city ? `${city}, ${country}` : country
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`

    const response = await fetch(url, {
      headers: { 'User-Agent': 'ColdE-App/1.0 (https://colde-indol.vercel.app)' },
    })

    const data = await response.json()

    if (data.length === 0) return null

    return {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
      displayName: data[0].display_name,
    }
  } catch (err) {
    console.error('Geocoding error:', err)
    return null
  }
}

// Search businesses using Overpass API
async function searchBusinesses(osmTag, lat, lon, radiusKm = 10) {
  const radiusMeters = radiusKm * 1000

  // Simplified clean query that works reliably
  const query = `[out:json][timeout:30];(node["${osmTag.key}"="${osmTag.value}"](around:${radiusMeters},${lat},${lon});way["${osmTag.key}"="${osmTag.value}"](around:${radiusMeters},${lat},${lon}););out tags;`

  console.log('Overpass query:', query)

  // Try primary server first then fallback
  const servers = [
    'https://overpass-api.de/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ]

  let lastError = null

  for (const server of servers) {
    try {
      console.log(`Trying server: ${server}`)

      const response = await fetch(server, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'ColdE-App/1.0',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(25000),
      })

      console.log(`Server response status: ${response.status}`)

      if (!response.ok) {
        lastError = new Error(`Server ${server} returned ${response.status}`)
        continue
      }

      const text = await response.text()
      console.log('Raw response length:', text.length)

      const data = JSON.parse(text)
      return data.elements || []

    } catch (err) {
      console.error(`Server ${server} failed:`, err.message)
      lastError = err
      continue
    }
  }

  throw lastError || new Error('All Overpass servers failed')
}

// Check if business has a website
function hasWebsite(tags) {
  return !!(
    tags?.website ||
    tags?.['contact:website'] ||
    tags?.url
  )
}

// Extract useful info from OSM tags
function extractBusinessInfo(element, niche, country, city) {
  const tags = element.tags || {}

  const name = tags.name || tags['name:en'] || 'Unknown Business'
  const phone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || null
  const email = tags.email || tags['contact:email'] || null
  const street = tags['addr:street'] || ''
  const housenumber = tags['addr:housenumber'] || ''
  const postcode = tags['addr:postcode'] || ''
  const district = tags['addr:suburb'] || tags['addr:district'] || city || ''

  const address = [housenumber, street, district, postcode, country]
    .filter(Boolean)
    .join(', ')

  return {
    name,
    address: address || `${city || country}`,
    phone,
    email,
    niche,
    country,
    city: city || '',
    hasWebsite: false,
    source: 'OpenStreetMap',
  }
}

export async function POST(request) {
  try {
    // Check for cron authorization or user session
    const authHeader = request.headers.get('authorization')
    const isCron = process.env.CRON_SECRET && authHeader === `Bearer ${process.env.CRON_SECRET}`

    if (!isCron) {
      // Verify user is logged in
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()

      console.log("User:", user?.email)

      if (!user) {
        return Response.json(
          { error: 'Unauthorized' },
          { status: 401 }
        )
      }
    }

    const { niche, country, city, limit = 20 } = await request.json()

    if (!niche || !country) {
      return Response.json(
        { error: 'Niche and country are required' },
        { status: 400 }
      )
    }

    // Step 1 — Get coordinates for the location
    console.log(`Finding coordinates for: ${city || country}`)
    const coords = await getCityCoordinates(city, country)

    //check ------------------------1
    // console.log("Coordinates:", coords)

    if (!coords) {
      return Response.json(
        { error: `Could not find location: ${city || country}` },
        { status: 400 }
      )
    }

    console.log(`Coordinates found: ${coords.lat}, ${coords.lon}`)

    // Step 2 — Get OSM tag for this niche
    const osmTag = nicheToOSMTag(niche)
    console.log(`Searching OSM for: ${osmTag.key}=${osmTag.value}`)

    // Step 3 — Search businesses on OpenStreetMap
    const elements = await searchBusinesses(
      osmTag,
      coords.lat,
      coords.lon,
      15 // 15km radius
    )

    // check -----------------1
    // console.log("OSM Results:", elements.length)

    console.log(`Found ${elements.length} raw results from OSM`)

    // Step 4 — Filter businesses WITHOUT websites
    const businessesWithoutWebsite = []

    for (const element of elements) {
      if (businessesWithoutWebsite.length >= limit) break

      const tags = element.tags || {}

      // Skip if no name
      if (!tags.name) continue

      // Skip if has website
      if (hasWebsite(tags)) continue

      const business = extractBusinessInfo(
        element, niche, country, city
      )
      businessesWithoutWebsite.push(business)
    }

    console.log(`Businesses without website: ${businessesWithoutWebsite.length}`)

    return Response.json({
      success: true,
      businesses: businessesWithoutWebsite,
      total: businessesWithoutWebsite.length,
      searched: elements.length,
      location: coords.displayName,
      source: 'OpenStreetMap (Overpass API)',
    })

  } catch (error) {
    console.error('Business finder error:', error)
    return Response.json(
      { error: 'Failed to find businesses: ' + error.message },
      { status: 500 }
    )
  }
}



// google place API billing is not working so that's why i am using openStreetMap



// import { createClient } from '@/lib/supabase/server'

// export async function POST(request) {
//   try {
//     // Verify user is logged in
//     const supabase = await createClient()
//     const { data: { user } } = await supabase.auth.getUser()

//     if (!user) {
//       return Response.json(
//         { error: 'Unauthorized' },
//         { status: 401 }
//       )
//     }

//     const { niche, country, city, limit = 20 } =
//       await request.json()

//     if (!niche || !country) {
//       return Response.json(
//         { error: 'Niche and country are required' },
//         { status: 400 }
//       )
//     }

//     // Build search query
//     const searchQuery = city
//       ? `${niche} in ${city} ${country}`
//       : `${niche} in ${country}`

//     // Call Google Places Text Search API
//     const placesResponse = await fetch(
//       `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(searchQuery)}&key=${process.env.GOOGLE_PLACES_API_KEY}`
//     )

//     const placesData = await placesResponse.json()

//     if (placesData.status !== 'OK' && placesData.status !== 'ZERO_RESULTS') {
//       console.error('Places API error:', placesData.status)
//       return Response.json(
//         { error: `Places API error: ${placesData.status}` },
//         { status: 500 }
//       )
//     }

//     const places = placesData.results || []

//     // Filter businesses that have NO website
//     // and get their details
//     const businessesWithoutWebsite = []

//     for (const place of places) {
//       if (businessesWithoutWebsite.length >= limit) break

//       try {
//         // Get full details for each place
//         const detailsResponse = await fetch(
//           `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=name,formatted_address,website,formatted_phone_number,rating,types&key=${process.env.GOOGLE_PLACES_API_KEY}`
//         )

//         const detailsData = await detailsResponse.json()
//         const details = detailsData.result

//         // Only include if NO website found
//         if (!details.website) {
//           businessesWithoutWebsite.push({
//             name: details.name || place.name,
//             address: details.formatted_address
//               || place.formatted_address,
//             phone: details.formatted_phone_number || null,
//             rating: details.rating || place.rating || null,
//             placeId: place.place_id,
//             niche,
//             country,
//             city: city || '',
//             hasWebsite: false,
//           })
//         }
//       } catch (err) {
//         console.error('Place details error:', err)
//         continue
//       }

//       // Small delay to respect API rate limits
//       await new Promise((r) => setTimeout(r, 200))
//     }

//     return Response.json({
//       success: true,
//       businesses: businessesWithoutWebsite,
//       total: businessesWithoutWebsite.length,
//       searched: places.length,
//     })

//   } catch (error) {
//     console.error('Business finder error:', error)
//     return Response.json(
//       { error: 'Failed to find businesses' },
//       { status: 500 }
//     )
//   }
// }