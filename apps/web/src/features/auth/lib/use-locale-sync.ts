import { useEffect, useRef } from 'react'
import { getLocale } from '@/shared/lib/locale'
import { useSaveLocale } from '../api/mutations'
import { useMe } from '../api/queries'

/**
 * Keeps the account's saved language equal to the one on screen (the `tis3a_locale` cookie), so what the server words
 * (city names) matches. One try per page load: a failure is retried on the next visit, never in a loop.
 */
export function useLocaleSync(): void {
  const me = useMe().data
  const { mutate } = useSaveLocale()
  const tried = useRef(false)

  useEffect(() => {
    const locale = getLocale()
    if (!me || me.locale === locale || tried.current) {
      return
    }
    tried.current = true
    mutate(locale)
  }, [me, mutate])
}
