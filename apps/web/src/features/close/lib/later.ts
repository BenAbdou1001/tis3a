import { guideLaterFlag } from '@/shared/lib/session-flags'

/** Set for the tab once the user put off the close of `date`: the guide leaves it alone. */
export const laterFlag = (date: string) => guideLaterFlag(`close:${date}`)
