import { useEffect, useState } from 'react'

/** The device clock in ms, updated at each minute boundary so "now" moves without a reload. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setTimeout(() => setNow(Date.now()), 60_000 - (now % 60_000))
    return () => clearTimeout(id)
  }, [now])
  return now
}
