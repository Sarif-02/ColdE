import { useEffect } from 'react'

// Ignore a previous workspace or page's outstanding reads after navigation.
export function useWorkspaceLoad(load, enabled = true) {
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    load(controller.signal)
    return () => controller.abort()
  }, [load, enabled])
}
