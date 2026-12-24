import { describe, expect, it } from 'vitest'
import { dayCells, slotsAhead } from '@/features/week/lib/calendar'
import type { WeekBlock, WeekDay, WeekSession } from '@/features/week/types'

const block = (overrides: Partial<WeekBlock> = {}): WeekBlock => ({
  name: 'after_dhuhr',
  start: 780,
  end: 900,
  type: 'focus',
  areaId: null,
  division: null,
  ...overrides,
})

const session = (overrides: Partial<WeekSession> = {}): WeekSession => ({
  id: 's',
  areaId: 'work',
  areaName: 'العمل',
  taskTitle: null,
  date: '2026-12-16',
  start: 790,
  end: 820,
  minutes: 30,
  block: 'after_dhuhr',
  ...overrides,
})

const day = (overrides: Partial<WeekDay> = {}): WeekDay => ({
  date: '2026-12-16',
  prayers: [{ name: 'dhuhr', minute: 750 }],
  blocks: [],
  sessions: [],
  ...overrides,
})

const at = (minute: number, today = '2026-12-16') => ({ today, minute })
const dhuhr = (of: WeekDay, clock = at(0)) =>
  dayCells(of, clock).find(({ prayer }) => prayer === 'dhuhr')!

describe('dayCells', () => {
  it('has one cell per prayer', () => {
    expect(dayCells(day(), at(0)).map(({ prayer }) => prayer)).toEqual([
      'fajr',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
    ])
  })

  it('adds the blocks of a prayer up per area, then the open time', () => {
    const cell = dhuhr(
      day({
        blocks: [
          block({ areaId: 'work' }),
          block({ name: 'before_asr', start: 900, end: 960, areaId: 'work' }),
        ],
      }),
    )
    expect(cell.lines).toEqual([
      { kind: 'planned', areaId: 'work', minutes: 180 },
    ])
    expect(dhuhr(day({ blocks: [block()] })).lines).toEqual([
      { kind: 'free', minutes: 120 },
    ])
  })

  it('names rest only where there is nothing else', () => {
    const rest = block({ type: 'rest' })
    expect(dhuhr(day({ blocks: [rest] })).lines).toEqual([
      { kind: 'rest', minutes: 120 },
    ])
    expect(
      dhuhr(
        day({
          blocks: [
            rest,
            block({ name: 'before_asr', start: 900, end: 960, areaId: 'work' }),
          ],
        }),
      ).lines,
    ).toEqual([{ kind: 'planned', areaId: 'work', minutes: 60 }])
  })

  it('reads a divided block from its parts, with the time after them open', () => {
    const cell = dhuhr(
      day({
        blocks: [
          block({
            areaId: 'work',
            division: {
              start: 780,
              parts: [
                { areaId: 'study', minutes: 40 },
                { areaId: null, minutes: 30 },
              ],
            },
          }),
        ],
      }),
    )
    expect(cell.lines).toEqual([
      { kind: 'planned', areaId: 'study', minutes: 40 },
      { kind: 'free', minutes: 50 },
    ])
  })

  it('counts today from now on, and drops a block with under 5 minutes left', () => {
    const today = day({ blocks: [block({ areaId: 'work' })] })
    expect(dhuhr(today, at(840)).lines).toEqual([
      { kind: 'planned', areaId: 'work', minutes: 60 },
    ])
    expect(dhuhr(today, at(896))).toMatchObject({ lines: [], blocks: [] })
  })

  it('shows only the work done on a past day, one line per area', () => {
    const cell = dhuhr(
      day({
        blocks: [block({ areaId: 'work' })],
        sessions: [
          session(),
          session({ id: 't', start: 830, minutes: 15 }),
          session({ id: 'u', areaId: 'gone', areaName: null, start: 860 }),
        ],
      }),
      at(0, '2026-12-18'),
    )
    expect(cell.lines).toEqual([
      { kind: 'done', areaId: 'work', name: 'العمل', minutes: 45, start: 790 },
      { kind: 'done', areaId: 'gone', name: null, minutes: 30, start: 860 },
    ])
    expect(cell.blocks).toEqual([])
    expect(cell.sessions).toHaveLength(3)
  })

  it('has begun once its adhan has passed', () => {
    expect(dhuhr(day(), at(700)).begun).toBe(false)
    expect(dhuhr(day(), at(760)).begun).toBe(true)
  })

  it('leaves the night before Fajr out until the user plans it', () => {
    const night = block({ name: 'before_fajr', start: 0, end: 300 })
    const fajr = (of: WeekBlock) => dayCells(day({ blocks: [of] }), at(0))[0]!
    expect(fajr(night).lines).toEqual([])
    expect(fajr({ ...night, areaId: 'work' }).lines).toHaveLength(1)
  })
})

describe('slotsAhead', () => {
  it('lists the planned time of the days left, soonest first', () => {
    const days = [
      day({ date: '2026-12-15', blocks: [block({ areaId: 'work' })] }),
      day({ blocks: [block({ areaId: 'work' }), block()] }),
      day({ date: '2026-12-17', blocks: [block({ areaId: 'study' })] }),
    ]
    expect(slotsAhead(days, at(840))).toEqual([
      { date: '2026-12-16', block: 'after_dhuhr', areaId: 'work', minutes: 60 },
      {
        date: '2026-12-17',
        block: 'after_dhuhr',
        areaId: 'study',
        minutes: 120,
      },
    ])
  })
})
