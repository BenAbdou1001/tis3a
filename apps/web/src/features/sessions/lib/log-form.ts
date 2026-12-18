import { t } from '@/shared/i18n/t'
import { hm, hmRange } from '@/shared/lib/date'
import type { LogDay, LogTask, Span } from '../types'

/** The task a log starts on: the area's open tasks planned this week, goal tasks first, oldest first; else none (''). */
export function pickTask(tasks: readonly LogTask[], areaId: string): string {
  const planned = tasks.filter(
    (task) => task.areaId === areaId && task.thisWeek,
  )
  return (planned.find((task) => task.isGoal) ?? planned[0])?.id ?? ''
}

/** The length presets of the log form, in minutes. */
export const LOG_PRESETS = [30, 60, 90, 120] as const

/** The longest preset the form picks by itself. */
const DEFAULT_MAX = 90

/** The last minute a typed end can name (`24:00` is not a clock input). */
export const LAST_MINUTE = 23 * 60 + 59

/** The first minute at or after `from` that no session in `busy` covers. */
export function firstFree(busy: readonly Span[], from: number): number {
  let cursor = from
  for (const span of [...busy].sort((a, b) => a.start - b.start)) {
    if (span.start <= cursor && cursor < span.end) {
      cursor = span.end
    }
  }
  return cursor
}

export interface LogDefaults extends Span {
  /** The preset picked, or `null` when none fits (the form opens on custom times). */
  preset: number | null
}

/**
 * Where a new log starts: the first free minute of `window` (a block, or the 90 minutes before now), with the longest
 * preset up to 1 h 30 that ends before the window ends, the next session and `latest` (now, today). None fits: custom
 * times.
 */
export function logDefaults(
  window: Span,
  busy: readonly Span[],
  latest: number,
): LogDefaults {
  const start = Math.min(
    firstFree(busy, window.start),
    Math.min(window.end, latest),
  )
  // It also stops before the next session, so the form never opens on an overlap.
  const cap = Math.min(
    window.end,
    latest,
    ...busy.filter((span) => span.start >= start).map((span) => span.start),
  )
  const preset = [...LOG_PRESETS]
    .reverse()
    .find((length) => length <= DEFAULT_MAX && start + length <= cap)
  if (preset) {
    return { start, end: start + preset, preset }
  }
  const end = Math.min(cap, start + DEFAULT_MAX)
  return { start, end: end > start ? end : start + 30, preset: null }
}

export interface LogProblem {
  message: string
  /** A one-tap fix: the times that clear the problem. */
  fix?: { label: string } & Span
}

/**
 * What is wrong with the typed times, first match wins, with a fix when there is an obvious one. `start`/`end` are
 * `null` when they are not times; `latest` is now (today) or the day's last minute.
 */
export function logProblem(
  start: number | null,
  end: number | null,
  busy: readonly Span[],
  latest: number,
): LogProblem | null {
  if (start === null) {
    return { message: t('sessions.log.problems.startInvalid') }
  }
  if (end === null) {
    return { message: t('sessions.log.problems.endInvalid') }
  }
  if (end <= start) {
    const fixed = Math.min(start + 60, latest)
    return {
      message: t('sessions.log.problems.endBeforeStart'),
      fix:
        fixed > start
          ? {
              label: t('sessions.log.fixes.endAt', { time: hm(fixed) }),
              start,
              end: fixed,
            }
          : undefined,
    }
  }
  if (end > latest) {
    return {
      message: t('sessions.log.problems.inFuture', { time: hm(latest) }),
      fix:
        latest > start
          ? { label: t('sessions.log.fixes.untilNow'), start, end: latest }
          : undefined,
    }
  }
  const other = busy.find((span) => span.start < end && start < span.end)
  if (other) {
    // After the session in the way and any session right behind it.
    const movedStart = firstFree(busy, other.end)
    const moved = { start: movedStart, end: movedStart + (end - start) }
    return {
      message: t('sessions.log.problems.overlap', {
        range: hmRange(other.start, other.end),
      }),
      fix:
        moved.end <= latest
          ? {
              label: t('sessions.log.fixes.startAfter', {
                time: hm(movedStart),
              }),
              ...moved,
            }
          : undefined,
    }
  }
  return null
}

/**
 * Where the session lands, as the server files it: the block holding its start, or the last block before it (a start
 * in a prayer gap), then whether it runs past that block's end and which adhans it crosses. Empty before any block.
 */
export function logPlacement(day: LogDay, times: Span): string {
  const block = day.blocks.filter((entry) => entry.start <= times.start).at(-1)
  if (!block) {
    return ''
  }
  const parts = [
    t('sessions.log.placement.filed', {
      block: t(`blocks.${block.name}`),
      range: hmRange(block.start, block.end),
    }),
  ]
  if (times.end > block.end) {
    parts.push(t('sessions.log.placement.runsPast'))
  }
  const crossed = day.prayers.filter(
    (prayer) => times.start < prayer.minute && prayer.minute < times.end,
  )
  if (crossed.length > 0) {
    parts.push(
      t('sessions.log.placement.crosses', {
        prayers: crossed
          .map(
            (prayer) => `${t(`prayers.${prayer.name}`)} ${hm(prayer.minute)}`,
          )
          .join(t('common.listSeparator')),
      }),
    )
  }
  return parts.join(' · ')
}
