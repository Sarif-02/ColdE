'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const columns =
  'id,full_name,agency_name,role,daily_limit,created_at,sender_email,sender_connected'
export function useAuth() {
  const [state, setState] = useState({
    user: null,
    profile: null,
    loading: true,
  })
  useEffect(() => {
    const client = createClient()
    let generation = 0,
      timer
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      const current = ++generation
      clearTimeout(timer)
      if (!session?.user) {
        setState({ user: null, profile: null, loading: false })
        return
      }
      // Supabase finishes its auth callback before the authenticated profile query starts.
      timer = setTimeout(async () => {
        const user = session.user
        const { data: profile } = await client
          .from('profiles')
          .select(columns)
          .eq('id', user.id)
          .maybeSingle()
        if (current === generation) setState({ user, profile, loading: false })
      }, 0)
    })
    return () => {
      generation++
      clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [])
  return state
}
