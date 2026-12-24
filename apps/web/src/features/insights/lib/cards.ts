import type { InsightsAreaDto, InsightsPeriodDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import {
  dayMonth,
  dayRange,
  duration,
  monthName,
  weekdayName,
} from '@/shared/lib/date'
import { SWATCH_CARD } from '@/shared/lib/swatch'
import { addDays } from '@/shared/lib/week'
import type { Insights, InsightsCard, InsightsPeriod } from '../types'
import { rangeText } from './range'

const max = <Item>(
  items: readonly Item[],
  of: (item: Item) => number,
): Item | undefined =>
  items.reduce<Item | undefined>(
    (best, item) => (best === undefined || of(item) > of(best) ? item : best),
    undefined,
  )

/** A duration inside a sentence: its parts never split over two lines. */
export const inText = (minutes: number): string =>
  duration(minutes).replaceAll(' ', '\u00a0')

export const dayTitle = (date: string): string =>
  `${weekdayName(date)} ${dayMonth(date)}`

const growth = (area: InsightsAreaDto): number =>
  area.previousMinutes === null ? 0 : area.minutes - area.previousMinutes

/** The area that gained the most over the period before, or the one with the most time when none gained. */
export function leadingArea(insights: Insights): InsightsAreaDto | undefined {
  const grown = max(insights.areas, growth)
  return grown && growth(grown) > 0
    ? grown
    : max(insights.areas, (area) => area.minutes)
}

/** The prayer period with the most time. */
export const bestPeriod = (insights: Insights): InsightsPeriodDto | undefined =>
  max(insights.periods, (period) => period.minutes)

/** The month or week in which `areas` got the most time together. */
export function strongestBar(areas: InsightsAreaDto[]): string {
  const bars = (areas[0]?.bars ?? []).map((bar, index) => ({
    start: bar.start,
    minutes: areas.reduce(
      (sum, area) => sum + (area.bars[index]?.minutes ?? 0),
      0,
    ),
  }))
  return max(bars, (bar) => bar.minutes)?.start ?? ''
}

function versus(delta: number, period: InsightsPeriod): string {
  const before = t(`insights.before.${period}`)
  return delta === 0
    ? t('insights.total.same', { before })
    : t(delta > 0 ? 'insights.total.more' : 'insights.total.less', {
        before,
        minutes: inText(Math.abs(delta)),
      })
}

function totalSentence(insights: Insights, period: InsightsPeriod): string {
  const { areaBarUnit, areas, focus, previous, isFirstWeek, to } = insights
  if (areaBarUnit === 'month') {
    return t('insights.total.bestMonth', {
      month: monthName(strongestBar(areas)),
    })
  }
  if (previous) {
    return versus(focus.minutes - previous.minutes, period)
  }
  if (areaBarUnit === 'week' && !isFirstWeek) {
    const start = strongestBar(areas)
    const next = areas[0]?.bars.find((bar) => bar.start > start)?.start
    return t('insights.total.bestWeek', {
      week: rangeText({ from: start, to: next ? addDays(next, -1) : to }),
    })
  }
  return t('insights.total.started')
}

function areaSentence(
  area: InsightsAreaDto,
  insights: Insights,
  period: InsightsPeriod,
): string {
  if (area.minutes === 0) {
    return t('insights.area.none')
  }
  const gained = growth(area)
  if (area === leadingArea(insights)) {
    return gained > 0
      ? t('insights.area.grew', {
          minutes: inText(gained),
          before: t(`insights.before.${period}`),
        })
      : t('insights.area.most')
  }
  return area.previousMinutes === null
    ? t('insights.area.share', {
        pct: Math.round((area.minutes / insights.focus.minutes) * 100),
      })
    : versus(gained, period)
}

/** The cards of a period with focus time, in the order of the row. `area` is the one chosen, or the leading one. */
export function insightsCards(
  insights: Insights,
  period: InsightsPeriod,
  area: InsightsAreaDto | undefined,
): InsightsCard[] {
  const best = bestPeriod(insights)
  const day = insights.days[0]
  const goal = insights.goals[0]
  const cards: (InsightsCard | undefined)[] = [
    {
      id: 'total',
      title: insights.isFirstWeek
        ? t('insights.total.firstWeek')
        : period === 'custom'
          ? rangeText({ from: insights.recordFrom, to: insights.to })
          : t(`insights.total.title.${period}`),
      figure: duration(insights.focus.minutes),
      sentence: totalSentence(insights, period),
      surface: 'bg-foreground text-card',
    },
    area && {
      id: 'area',
      title: area.name,
      figure: duration(area.minutes),
      sentence: areaSentence(area, insights, period),
      surface: SWATCH_CARD[area.swatch],
    },
    best && {
      id: 'time',
      title: t('insights.time.title'),
      figure: t(`insights.periods.${best.period}`),
      sentence: t('insights.time.sentence', {
        minutes: inText(best.minutes),
        total: inText(insights.focus.minutes),
      }),
      surface: 'bg-[color-mix(in_oklab,var(--primary)_13%,var(--card))]',
    },
    day && {
      id: 'day',
      title: t('insights.day.title'),
      figure: duration(day.minutes),
      sentence: `${dayTitle(day.date)}.`,
      surface: 'bg-[color-mix(in_oklab,var(--foreground)_9%,var(--card))]',
    },
    goal && {
      id: 'goal',
      title: t('insights.goal.title'),
      figure: goal.goalText,
      sentence: t(
        goal.tasks.length > 0 ? 'insights.goal.with' : 'insights.goal.week',
        {
          week: dayRange(goal.weekStart, addDays(goal.weekStart, 6)),
          count: goal.tasks.length,
        },
      ),
      surface: 'bg-primary text-primary-foreground',
    },
  ]
  return cards.filter((card) => card !== undefined)
}
