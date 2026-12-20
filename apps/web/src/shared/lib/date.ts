import { t } from '@/shared/i18n/t'

// The one place that formats clock times, durations and dates (guides/frontend/i18n-rtl.md §2). Components never call
// `toLocaleString` or `Intl` themselves. Fixed locale and Latin digits: the server render and the browser print the
// same text, and times match the brand board.

const pad = (value: number) => String(value).padStart(2, '0')

/** A minute of the day (0–1440) as "HH:MM", 24-hour, Latin digits. 1440 is "24:00", the end of the day. */
export function hm(minute: number): string {
  const total = Math.round(minute)
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

/** "14:05–15:05", isolated left to right (LRI…PDI) so the Arabic text around it never reverses the two times. */
export function hmRange(from: number, to: number): string {
  return `\u2066${hm(from)}–${hm(to)}\u2069`
}

/** A length in minutes as "1 س 30 د": Latin digits, Arabic unit letters, a zero part left out ("2 س", "45 د"). */
export function duration(minutes: number): string {
  const total = Math.round(minutes)
  const hours = Math.floor(total / 60)
  const rest = total % 60
  const parts: string[] = []
  if (hours > 0) {
    parts.push(`${hours} ${t('time.hourUnit')}`)
  }
  if (rest > 0 || hours === 0) {
    parts.push(`${rest} ${t('time.minuteUnit')}`)
  }
  return parts.join(' ')
}

// Calendar days are local dates ("2026-12-09", domain-rules). They parse as UTC midnight, so format them in UTC: the
// day then never shifts with the machine's time zone.
const dayOptions = { numberingSystem: 'latn', timeZone: 'UTC' } as const
const weekdayFormat = new Intl.DateTimeFormat('ar', {
  ...dayOptions,
  weekday: 'long',
})
const dayMonthFormat = new Intl.DateTimeFormat('ar', {
  ...dayOptions,
  day: 'numeric',
  month: 'long',
})
const monthFormat = new Intl.DateTimeFormat('ar', {
  ...dayOptions,
  month: 'short',
})
const fullDateFormat = new Intl.DateTimeFormat('ar', {
  ...dayOptions,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** A local date ("2026-12-09") or a `Date` at UTC midnight. */
export type CalendarDay = Date | string

/** "الأربعاء" */
export function weekdayName(day: CalendarDay): string {
  return weekdayFormat.format(new Date(day))
}

/** "9 ديسمبر" */
export function dayMonth(day: CalendarDay): string {
  return dayMonthFormat.format(new Date(day))
}

/** "ديسمبر" */
export function monthName(day: CalendarDay): string {
  return monthFormat.format(new Date(day))
}

/** "الأربعاء، 9 ديسمبر 2026" */
export function fullDate(day: CalendarDay): string {
  return fullDateFormat.format(new Date(day))
}

/** "بعد 5 دقائق" (Latin digits, the Arabic plural form); 0 reads "الآن". */
export function relativeMinutes(count: number): string {
  return t('time.inMinutes', { count })
}

/** An instant as "HH:MM" at a place (IANA zone; the browser's zone when unknown), 24-hour, Latin digits. */
export function hmIn(
  timezone: string | undefined,
  instant: Date | string,
): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(instant))
}

/** Today's calendar date ("2026-12-09") in an IANA zone, so "today" is the day at that place, not on this machine. */
export function localDateIn(timezone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}
