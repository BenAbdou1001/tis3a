import { useEffect, useState } from 'react'
import type { Coordinates } from '../types'

export type Geolocation =
  | { status: 'locating' }
  | { status: 'granted'; coords: Coordinates }
  | { status: 'unavailable' }

const TIMEOUT_MS = 10_000

/** Asks the browser where it is, once, when the step mounts. Denied, failed and unsupported all read `unavailable`. */
export function useGeolocation(): Geolocation {
  const [state, setState] = useState<Geolocation>({ status: 'locating' })
  useEffect(() => {
    let live = true
    if (!('geolocation' in navigator)) {
      // No API reads as a failed lookup, and, like one, answers after the render.
      queueMicrotask(() => live && setState({ status: 'unavailable' }))
      return () => {
        live = false
      }
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        live &&
        setState({
          status: 'granted',
          coords: { lat: coords.latitude, lng: coords.longitude },
        }),
      () => live && setState({ status: 'unavailable' }),
      { timeout: TIMEOUT_MS, maximumAge: 10 * 60 * 1000 },
    )
    return () => {
      live = false
    }
  }, [])
  return state
}
