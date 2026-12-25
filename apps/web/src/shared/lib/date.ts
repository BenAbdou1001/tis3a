import { getLocale } from '@/shared/lib/locale'
import type { Locale } from '@/shared/lib/locale'
import { t } from '@/shared/i18n/t'

// The one place that formats clock times, durations and dates (guides/frontend/i18n-rtl.md §2). Components never call
// `toLocaleString` or `Intl` themselves. The language follows `getLocale()` (the same on the server and in the
// browser), digits are always Latin, so both renders print the same text and times match the brand board.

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

function makeFormats(locale: Locale) {
  // English dates read day-month ("Wednesday 9 December 2026"), as the Arabic ones do.
  const tag = locale === 'ar' ? 'ar' : 'en-GB'
  return {
    weekday: new Intl.DateTimeFormat(tag, { ...dayOptions, weekday: 'long' }),
    letter: new Intl.DateTimeFormat(tag, { ...dayOptions, weekday: 'narrow' }),
    dayMonth: new Intl.DateTimeFormat(tag, {
      ...dayOptions,
      day: 'numeric',
      month: 'long',
    }),
    month: new Intl.DateTimeFormat(tag, { ...dayOptions, month: 'short' }),
    monthYear: new Intl.DateTimeFormat(tag, {
      ...dayOptions,
      month: 'long',
      year: 'numeric',
    }),
    full: new Intl.DateTimeFormat(tag, {
      ...dayOptions,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  }
}

const formats: Record<Locale, ReturnType<typeof makeFormats>> = {
  ar: makeFormats('ar'),
  en: makeFormats('en'),
}

/** A local date ("2026-12-09") or a `Date` at UTC midnight. */
export type CalendarDay = Date | string

/** "الأربعاء" */
export function weekdayName(day: CalendarDay): string {
  return formats[getLocale()].weekday.format(new Date(day))
}

/** "ر": the letter of a weekday, over the columns of a week. The full name goes beside it for screen readers. */
export function weekdayLetter(day: CalendarDay): string {
  return formats[getLocale()].letter.format(new Date(day))
}

/** The day of the month, "9". */
export function dayNumber(day: string): number {
  return Number(day.slice(8))
}

/** "21 – 27 ديسمبر", "28 ديسمبر – 3 يناير" over two months, or the one day. */
export function dayRange(from: string, to: string): string {
  if (from === to) {
    return dayMonth(from)
  }
  const sameMonth = from.slice(0, 7) === to.slice(0, 7)
  return `${sameMonth ? dayNumber(from) : dayMonth(from)} – ${dayMonth(to)}`
}

/** "9 ديسمبر" */
export function dayMonth(day: CalendarDay): string {
  return formats[getLocale()].dayMonth.format(new Date(day))
}

/** "ديسمبر" */
export function monthName(day: CalendarDay): string {
  return formats[getLocale()].month.format(new Date(day))
}

/** "ديسمبر 2026" */
export function monthYear(day: CalendarDay): string {
  return formats[getLocale()].monthYear.format(new Date(day))
}

const hijriMonth = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  timeZone: 'UTC',
  month: 'numeric',
})

/** Whether a local date falls in Ramadan, by the Umm al-Qura calendar. */
export function isRamadan(day: string): boolean {
  return hijriMonth.format(new Date(day)) === '9'
}

/** "الأربعاء، 9 ديسمبر 2026" */
export function fullDate(day: CalendarDay): string {
  return formats[getLocale()].full.format(new Date(day))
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
