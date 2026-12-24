import { useSyncExternalStore } from 'react'

// Tailwind's `lg`: from here a page has its side column.
const QUERY = '(min-width: 64rem)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/** For what CSS cannot choose, as a popover on desktop and a sheet on phones. False on the server. */
export const useIsDesktop = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )
