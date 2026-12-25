import { describe, expect, it } from 'vitest'
import { dayCells, slotsAhead, weekColumns } from '@/features/week/lib/calendar'
import type { WeekBlock, WeekDay, WeekSession } from '@/features/week/types'

const block = (overrides: Partial<WeekBlock> = {}): WeekBlock => ({
  name: 'after_dhuhr',
  start: 780,
  end: 900,
  type: 'focus',
  areaId: null,
  plannedMinutes: null,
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
  dayCells(of, clock, ['after_dhuhr'])[0]!

describe('dayCells', () => {
  it('keeps the time before a prayer apart from the time after it', () => {
    const of = day({
      blocks: [
        block({ areaId: 'work' }),
        block({ name: 'before_asr', start: 900, end: 960, type: 'rest' }),
      ],
    })
    const columns = weekColumns([of, day({ blocks: [block()] })])
    expect(columns).toEqual(['after_dhuhr', 'before_asr'])
    expect(dayCells(of, at(0), columns).map(({ lines }) => lines)).toEqual([
      [{ kind: 'planned', areaId: 'work', minutes: 120 }],
      [{ kind: 'rest', minutes: 60 }],
    ])
    expect(dhuhr(day({ blocks: [block()] })).lines).toEqual([
      { kind: 'free', minutes: 120 },
    ])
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
    expect(dhuhr(today, at(896))).toMatchObject({ lines: [], ahead: null })
  })

  it('keeps a session ahead until it is done, at any time of its block', () => {
    const placed = block({ areaId: 'work', plannedMinutes: 60 })
    const lines = (minute: number, sessions: WeekSession[] = []) =>
      dhuhr(day({ blocks: [placed], sessions }), at(minute)).lines.filter(
        ({ kind }) => kind !== 'done',
      )
    const left = (minutes: number) => [
      { kind: 'planned', areaId: 'work', minutes },
    ]
    expect(lines(0)).toEqual(left(60))
    expect(lines(830)).toEqual(left(60))
    expect(lines(860)).toEqual(left(40))
    expect(lines(830, [session()])).toEqual(left(30))
    expect(lines(830, [session({ minutes: 60 })])).toEqual([])
    expect(lines(830, [session({ areaId: 'study' })])).toEqual(left(60))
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
    expect(cell.ahead).toBeNull()
    expect(cell.sessions).toHaveLength(3)
  })

  it('has begun once its first minute has passed', () => {
    const today = day({ blocks: [block()] })
    expect(dhuhr(today, at(780)).begun).toBe(false)
    expect(dhuhr(today, at(781)).begun).toBe(true)
    expect(dhuhr(day(), at(800)).begun).toBe(false)
  })

  it('leaves the night before Fajr out until the user plans it', () => {
    const night = block({ name: 'before_fajr', start: 0, end: 300 })
    const columns = (of: Partial<WeekDay>) => weekColumns([day(), day(of)])
    expect(columns({ blocks: [night] })).toEqual([])
    expect(columns({ blocks: [{ ...night, areaId: 'work' }] })).toEqual([
      'before_fajr',
    ])
    expect(columns({ sessions: [session({ block: 'before_fajr' })] })).toEqual([
      'before_fajr',
    ])
    expect(
      dayCells(day({ blocks: [night] }), at(0), ['before_fajr'])[0]!.lines,
    ).toEqual([])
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
