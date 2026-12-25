import { describe, expect, it } from 'vitest'
import { BLOCKS } from '@tis3a/contracts'
import type { Block, BlockSettingDto } from '@tis3a/contracts'
import { planDays, switchPeriod } from '@/features/plans/lib/calendar'
import type { PreviewDay } from '@/features/plans/types'

const settings = (...focus: Block[]): BlockSettingDto[] =>
  BLOCKS.map((block) => ({
    block,
    type: focus.includes(block) ? 'focus' : 'rest',
  }))
const focusOf = (list: readonly BlockSettingDto[]) =>
  list.filter(({ type }) => type === 'focus').map(({ block }) => block)

const day = (date: string): PreviewDay => ({
  date,
  prayers: [],
  blocks: [
    { name: 'after_fajr', start: '06:30', end: '09:00', durationMinutes: 150 },
    { name: 'after_dhuhr', start: '13:00', end: '15:00', durationMinutes: 120 },
  ].map((block) => ({ ...block, name: block.name as Block, type: 'focus' })),
})
const kinds = (days: ReturnType<typeof planDays>) =>
  days.map(({ cells }) => cells.slice(0, 2).map(({ kind }) => kind))

describe('planDays', () => {
  const focus = settings('after_fajr', 'after_dhuhr')
  const days = [day('2026-12-21'), day('2026-12-22'), day('2026-12-23')]

  it('leaves out the days behind and marks what is over today', () => {
    const plan = planDays(days, focus, [{ key: 'a', points: 9 }], {
      date: '2026-12-22',
      time: '10:00',
    })
    expect(plan.map(({ date }) => date)).toEqual(['2026-12-22', '2026-12-23'])
    expect(kinds(plan)).toEqual([
      ['over', 'focus'],
      ['focus', 'focus'],
    ])
    expect(plan[1]?.cells[0]?.keys).toEqual(['a'])
  })

  it('places nothing for points not given, nor in own hours', () => {
    const now = { date: '2026-12-21', time: '00:00' }
    for (const points of [[{ key: 'a', points: 0 }], null]) {
      const cells = planDays(days, focus, points, now).flatMap((d) => d.cells)
      expect(cells.flatMap(({ keys }) => keys)).toEqual([])
    }
  })

  it('follows the settings before the days are read again', () => {
    const now = { date: '2026-12-21', time: '00:00' }
    const plan = planDays(days, settings('after_dhuhr'), null, now)
    expect(kinds(plan)[0]).toEqual(['rest', 'focus'])
  })
})

describe('switchPeriod', () => {
  it('gives back what the period had, and leaves the night alone', () => {
    const before = settings('before_fajr', 'before_dhuhr')
    const rest = switchPeriod(before, before, 'fajr')
    expect(focusOf(rest)).toEqual(['before_fajr'])
    expect(switchPeriod(rest, before, 'fajr')).toEqual(before)
  })

  it('starts a period that was all rest with the block after the prayer', () => {
    const before = settings()
    expect(focusOf(switchPeriod(before, before, 'asr'))).toEqual(['after_asr'])
  })
})
