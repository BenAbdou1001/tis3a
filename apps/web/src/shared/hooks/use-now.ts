import { useEffect, useState } from 'react'

/** The device clock in ms, updated at each `stepMs` boundary (a minute by default) so "now" moves without a reload. */
export function useNow(stepMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), stepMs - (now % stepMs))
    return () => clearTimeout(id)
  }, [now, stepMs])
  return now
}
