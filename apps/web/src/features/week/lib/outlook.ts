import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import type { WeekClock, WeekView } from '../types'
import { slotsAhead } from './calendar'

export interface Outlook {
  title: string
  /** How what is left can be reached, in a sentence or two; empty when there is nothing to say. */
  text: string
}

const MINUTE_STEP = 5

/** What is left of the week, or of one area of it, and how it can be reached. */
export function weekOutlook(
  view: WeekView,
  areaId: string | null,
  clock: WeekClock,
): Outlook {
  const area = view.areas.find((entry) => entry.id === areaId)
  const logged = area ? area.loggedMinutes : view.loggedMinutes
  const target = area ? area.plannedMinutes : view.targetMinutes
  const left = target - logged
  if (view.isPast || (area && area.points === 0)) {
    return {
      title: t('week.outlook.logged', { length: duration(logged) }),
      text: view.isPast || !view.plan ? '' : t('week.outlook.outside'),
    }
  }
  if (!view.isCurrent) {
    return {
      title: t('week.outlook.planned', { length: duration(target) }),
      text: '',
    }
  }
  if (left <= 0) {
    return {
      title: t('week.outlook.reached'),
      text: t(area ? 'week.outlook.reachedArea' : 'week.outlook.reachedAll'),
    }
  }
  const title = t('week.outlook.left', { length: duration(left) })
  if (!view.plan) {
    return { title, text: '' }
  }

  const idle = area
    ? []
    : view.areas.filter(
        ({ points, loggedMinutes }) => points > 0 && loggedMinutes === 0,
      )
  const slots = slotsAhead(view.days, clock).filter(
    (slot) => !area || slot.areaId === area.id,
  )
  const nearest =
    slots.find((slot) => idle.some(({ id }) => id === slot.areaId)) ?? slots[0]
  const parts = [
    ...(idle.length > 0
      ? [
          t('week.outlook.notStarted', {
            areas: idle.map(({ name }) => name).join(t('common.listSeparator')),
          }),
        ]
      : []),
    ...(nearest
      ? [
          t('week.outlook.nearest', {
            day:
              nearest.date === clock.today
                ? t('week.calendar.today')
                : weekdayName(nearest.date),
            block: t(`blocks.${nearest.block}`),
          }),
        ]
      : [pace(view, left, clock)]),
  ]
  if (nearest && idle.length === 0) {
    const missing = left - slots.reduce((sum, { minutes }) => sum + minutes, 0)
    parts.push(
      missing > 0
        ? t('week.outlook.missing', { length: duration(missing) })
        : t('week.outlook.enough'),
    )
  }
  return { title, text: parts.join(' ') }
}

/** Without slots (the user picks each time): the same length every day that is left, today included. */
function pace(view: WeekView, left: number, { today }: WeekClock): string {
  const days = view.days.filter(({ date }) => date >= today)
  const last = days.at(-1)
  if (!last || days.length === 1) {
    return t('week.outlook.paceToday')
  }
  return t('week.outlook.pace', {
    length: duration(Math.ceil(left / days.length / MINUTE_STEP) * MINUTE_STEP),
    day: weekdayName(last.date),
  })
}
