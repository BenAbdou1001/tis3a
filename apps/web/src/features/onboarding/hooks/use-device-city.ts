import { useSyncExternalStore } from 'react'
import { useCitySearch } from '../api/queries'

const never = () => () => {}
const deviceTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** The main city of the device's time zone ("Africa/Algiers"), found without asking for the user's location. */
export function useDeviceCity() {
  // The server does not know it: there the city is still being looked for.
  const timezone = useSyncExternalStore(never, deviceTimezone, () => null)
  const name = timezone?.split('/').slice(1).at(-1)?.replaceAll('_', ' ') ?? ''
  const search = useCitySearch(name)
  return {
    // Cities share names: only the one that keeps the device's time is it.
    city: search.data?.find((place) => place.timezone === timezone) ?? null,
    looking: timezone === null || (name !== '' && search.isPending),
  }
}
