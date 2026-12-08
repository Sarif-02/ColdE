import { actor, route } from '@/lib/recovery/api'
export const POST = route(async () => {
  await actor('contact_lookup')
  return {
    results: [],
    message: 'Add an authorized business contact in Contacts.',
    source: 'user_provided',
  }
})
