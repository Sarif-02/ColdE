// Reviewed migration 21 digests. Preserve full coordinate precision for exact replay.
export const catalog = [
  {"country":"AE","city":"Dubai","release":"2026-11-18.0","bbox":[55.263,25.197,55.279,25.212999999999997],"digest":"96b0155d0d0eca669223d927ca76915e22a2f993d8b4958b384ddaaec556fe76","count":306,"email":119,"role":52},
  {"country":"AU","city":"Sydney","release":"2026-11-18.0","bbox":[151.201,-33.876000000000005,151.217,-33.86],"digest":"55eb83233f24d8bc189732adb1d7b6b39b7857fb5d90d7cca80b533817e5bfdd","count":984,"email":367,"role":151},
  {"country":"CA","city":"Toronto","release":"2026-11-18.0","bbox":[-79.39099999999999,43.644999999999996,-79.375,43.661],"digest":"24d9802e600fa9540702ccf11f0e4fbde4ddd8e82f87cca127bb8b31de352668","count":453,"email":150,"role":58},
  {"country":"DE","city":"Berlin","release":"2026-11-18.0","bbox":[13.397,52.512,13.412999999999998,52.528000000000006],"digest":"c337da32916505184d6ac172f6b29f0726377731412ec2f59d1b9dca085c1fe9","count":265,"email":103,"role":51},
  {"country":"FR","city":"Paris","release":"2026-11-18.0","bbox":[2.344,48.849,2.36,48.865],"digest":"810284e0a60e0e5e8ff26222d8918d29aff8263e1284a75be9ae0328d465d9ca","count":670,"email":164,"role":51},
  {"country":"GB","city":"Bristol","release":"2026-11-18.0","bbox":[-2.602,51.446,-2.586,51.462],"digest":"ade76ab9857c58b0d36505bee978df9b9727414c6b6e93b4adce30b2205e3db0","count":296,"email":82,"role":29},
  {"country":"GB","city":"London","release":"2026-11-18.0","bbox":[-0.1356,51.499199999999995,-0.11959999999999998,51.5152],"digest":"0056b088a74ba7a0fcc9f44a8fadd2d1725fca169da4b51daffe20405a5b41bd","count":773,"email":203,"role":94},
  {"country":"IN","city":"Mumbai","release":"2026-11-18.0","bbox":[72.8267,18.9308,72.8427,18.9468],"digest":"2d72265e2d72b53d8663af0e9374703b87c198f6442ce43d769f22eafccafa02","count":157,"email":61,"role":10},
  {"country":"NZ","city":"Auckland","release":"2026-11-18.0","bbox":[174.756,-36.857,174.77200000000002,-36.840999999999994],"digest":"902abacab06fa2e6d7cf3cd9c16f5dcd96aeecff3e94ee5f319e938e6f602217","count":413,"email":237,"role":71},
  {"country":"SG","city":"Singapore","release":"2026-11-18.0","bbox":[103.843,1.281,103.859,1.297],"digest":"840365b3720c114cf151365293085fc14448eb0964413b647f6cbf254637e06b","count":1114,"email":448,"role":117},
  {"country":"US","city":"New York","release":"2026-11-18.0","bbox":[-74.014,40.705999999999996,-73.998,40.722],"digest":"adbf2f965d3dfcc245fb25af7e8028c02bb22f10a931ea6fbdde112a3042f04e","count":767,"email":242,"role":94},
  {"country":"ZA","city":"Cape Town","release":"2026-11-18.0","bbox":[18.416,-33.933,18.432,-33.916999999999994],"digest":"d58138f10e84358c817352abba148dcabd8a38c33b2cf84fd2c6a230ffc256b2","count":366,"email":215,"role":75},
]

// User-supplied city names never leave the server or become command arguments.
export function pendingRegions({ requests, installed }) {
  if (!Array.isArray(requests) || !Array.isArray(installed)) throw Error('Invalid regional queue')
  const matches = entry => row => row.country === entry.country && row.city_key === entry.city.toLowerCase()
  const due = catalog.filter(entry => requests.some(matches(entry)) && !installed.some(matches(entry)))
  const awaitingReview = requests.filter(row => !catalog.some(entry => matches(entry)(row))).length
  return { due: due.slice(0, 3).map(entry => entry.digest), awaitingReview }
}
