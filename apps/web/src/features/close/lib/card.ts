import { SHARE_NOTE_MAX } from '@tis3a/contracts'
import type { CardFigures, ClosePreview } from '../types'

/** `h:mm`, as the server's card prints the focused time. */
export const cardHours = (minutes: number): string =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

/** The figures of the share card, from the same preview the server renders it from (A5.2 `cardTree`). */
export function cardFigures(
  preview: ClosePreview,
  note: string | null,
): CardFigures {
  const { streak } = preview
  return {
    hours: cardHours(preview.minutes),
    sessions: preview.sessionCount,
    streak: streak && {
      days: streak.days,
      habitName: streak.habitName,
      percent: Math.round(streak.consistency * 100),
    },
    note: note && note.length <= SHARE_NOTE_MAX ? note : null,
  }
}
