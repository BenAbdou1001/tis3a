import { useHydrated } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

/**
 * The device clock in ms, updated at each `stepMs` boundary (a minute by default) so "now" moves without a reload.
 * `receivedAt` is when the data it is shown with arrived (`dataUpdatedAt`): the first render of a page that comes from
 * the server uses it, since the two clocks have moved apart by then and the page would not match.
 */
export function useNow(receivedAt: number, stepMs = 60_000): number {
  const isHydrated = useHydrated()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), stepMs - (now % stepMs))
    return () => clearTimeout(id)
  }, [now, stepMs])
  return isHydrated ? now : receivedAt
}
