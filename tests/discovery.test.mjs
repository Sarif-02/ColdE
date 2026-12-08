import test from 'node:test'
import assert from 'node:assert/strict'
import {searchBusinesses} from '../lib/recovery/discovery.js'
const selection={country:'GB',city:'Bristol',category:'Bakery'}

test('unavailable providers and unsupported categories have actionable errors',async()=>{
 delete process.env.OSM_GEOCODER_URL
 await assert.rejects(searchBusinesses({...selection,provider:'osm'}),/Configure/)
 await assert.rejects(searchBusinesses({...selection,provider:'osm',category:'unexpected'}),/category/)
 await assert.rejects(searchBusinesses({...selection,provider:'google'}),/disabled/)
})
test('OSM adapter preserves attribution and time and excludes contact fields',async t=>{
 process.env.OSM_GEOCODER_URL='https://geocoder.example.test/'
 process.env.OSM_OVERPASS_URL='https://overpass.example.test/'
 t.mock.method(globalThis,'fetch',async url=>{
  if(new URL(url).hostname==='geocoder.example.test')return Response.json([{lat:'51.45',lon:'-2.59'}])
  return Response.json({osm3s:{timestamp_osm_base:'2026-11-01T12:00:00Z'},elements:[
   {type:'node',id:1,tags:{name:'Fixture bakery',email:'fixture@example.test'}},
   {type:'way',id:2,tags:{name:'Second bakery',website:'https://instagram.com/example'}}]})
 })
 const [first,second]=await searchBusinesses({...selection,provider:'osm'})
 assert.equal(first.classification.status,'unconfirmed')
 assert.ok(!Object.hasOwn(first,'email'))
 assert.equal(first.observed_at,'2026-11-01T12:00:00Z')
 assert.match(first.attribution,/OpenStreetMap/)
 assert.equal(second.classification.status,'social_media_only')
})
test('upstream discovery failures surface as failures',async t=>{
 process.env.OSM_GEOCODER_URL='https://unavailable.example.test/'
 process.env.OSM_OVERPASS_URL='https://overpass.example.test/'
 t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}))
 await assert.rejects(searchBusinesses({...selection,provider:'osm'}),/unavailable/)
})
