import { describe, expect, it } from 'vitest'
import { BLOCKS } from '@tis3a/contracts'
import type { Block, BlockSettingDto } from '@tis3a/contracts'
import { planDays } from '@/features/plans/lib/calendar'
import type { PreviewDay } from '@/features/plans/types'

const settings = (...focus: Block[]): BlockSettingDto[] =>
  BLOCKS.map((block) => ({
    block,
    type: focus.includes(block) ? 'focus' : 'rest',
  }))

const day = (date: string): PreviewDay => ({
  date,
  prayers: [],
  blocks: [
    { name: 'after_fajr', start: '06:30', end: '09:00', durationMinutes: 150 },
    { name: 'after_dhuhr', start: '13:00', end: '15:00', durationMinutes: 120 },
  ].map((block) => ({ ...block, name: block.name as Block, type: 'focus' })),
})
const kinds = (days: ReturnType<typeof planDays>) =>
  days.map(({ cells }) => cells.map(({ kind }) => kind))

describe('planDays', () => {
  const focus = settings('after_fajr', 'after_dhuhr')
  const days = [day('2026-12-21'), day('2026-12-22'), day('2026-12-23')]

  it('leaves out the days behind and marks what is over today', () => {
    const plan = planDays(days, focus, [{ key: 'a', minutes: 210 }], {
      date: '2026-12-22',
      time: '10:00',
    })
    expect(plan.map(({ date }) => date)).toEqual(['2026-12-22', '2026-12-23'])
    expect(kinds(plan)).toEqual([
      ['over', 'focus'],
      ['focus', 'focus'],
    ])
    // Nothing is placed in the morning that is over: all of it is still ahead.
    expect(plan.map(({ cells }) => cells.map(({ slot }) => slot))).toEqual([
      [null, { key: 'a', minutes: 90 }],
      [
        { key: 'a', minutes: 90 },
        { key: 'a', minutes: 30 },
      ],
    ])
  })

  it('places nothing without hours, nor in own hours', () => {
    const now = { date: '2026-12-21', time: '00:00' }
    for (const hours of [[{ key: 'a', minutes: 0 }], null]) {
      const cells = planDays(days, focus, hours, now).flatMap((d) => d.cells)
      expect(cells.filter(({ slot }) => slot !== null)).toEqual([])
    }
  })

  it('keeps a day without focus free, whatever the settings say', () => {
    const now = { date: '2026-12-21', time: '00:00' }
    const plan = planDays(
      [{ ...day('2026-12-21'), off: true }, day('2026-12-22')],
      focus,
      [{ key: 'a', minutes: 90 }],
      now,
    )
    expect(kinds(plan)).toEqual([
      ['rest', 'rest'],
      ['focus', 'focus'],
    ])
    expect(plan[1]?.cells.some(({ slot }) => slot)).toBe(true)
  })

  it('follows the settings before the days are read again', () => {
    const now = { date: '2026-12-21', time: '00:00' }
    const plan = planDays(days, settings('after_dhuhr'), null, now)
    expect(kinds(plan)[0]).toEqual(['rest', 'focus'])
  })

  it('has a column for each block of the days left, but the night', () => {
    const evening = { start: '17:00', end: '17:40', durationMinutes: 40 }
    const last: PreviewDay = {
      ...day('2026-12-22'),
      blocks: [
        { name: 'before_fajr', type: 'rest', ...evening },
        { name: 'before_maghrib', type: 'rest', ...evening },
      ],
    }
    const now = { date: '2026-12-21', time: '00:00' }
    const plan = planDays([days[0]!, last], focus, null, now)
    expect(plan[0]!.cells.map(({ block }) => block)).toEqual([
      'after_fajr',
      'after_dhuhr',
      'before_maghrib',
    ])
    expect(kinds(plan)).toEqual([
      ['focus', 'focus', 'none'],
      ['none', 'none', 'rest'],
    ])
  })
})
