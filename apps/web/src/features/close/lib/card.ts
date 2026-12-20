import { SHARE_NOTE_MAX } from '@tis3a/contracts'
import type { CardFigures, ClosePreview } from '../types'

const DAY_MINUTES = 1440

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

/** The prayer-clock ring of the day (A5.2 `ringSvg`): 24 h around, midnight at the top, a session an arc, a prayer a tick. */
export function ringPaths(
  sessions: { start: number; minutes: number }[],
  prayers: number[],
  size: number,
) {
  const stroke = size * 0.07
  const radius = (size - stroke) / 2
  const centre = size / 2
  const point = (minute: number, at = radius) => {
    const angle = (minute / DAY_MINUTES) * 2 * Math.PI - Math.PI / 2
    return `${centre + at * Math.cos(angle)},${centre + at * Math.sin(angle)}`
  }
  return {
    stroke,
    radius,
    centre,
    arcs: sessions.map(({ start, minutes }) => {
      // A whole-day arc would start and end on one point and draw nothing.
      const end = Math.min(start + minutes, start + DAY_MINUTES - 1)
      const large = end - start > DAY_MINUTES / 2 ? 1 : 0
      return `M${point(start)} A${radius} ${radius} 0 ${large} 1 ${point(end)}`
    }),
    ticks: prayers.map(
      (minute) =>
        `M${point(minute, radius - stroke / 2)} L${point(minute, radius + stroke / 2)}`,
    ),
  }
}
