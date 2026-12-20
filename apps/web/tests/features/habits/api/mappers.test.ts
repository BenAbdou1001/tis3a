import { describe, expect, it } from 'vitest'
import {
  checkedNow,
  toHabit,
  toHabitBlocks,
} from '@/features/habits/api/mappers'
import { habitWindow } from '@/features/habits/lib/window'
import { todayFixture } from '../../../mocks/fixtures/today'
import { habitFixture } from '../../../mocks/fixtures/weeks'

describe('toHabit', () => {
  it("maps today's window to minutes", () => {
    expect(toHabit(habitFixture())).toEqual({
      id: habitFixture().id,
      name: 'قراءة القرآن',
      swatch: 'forest',
      block: 'after_fajr',
      minutes: 30,
      start: 390,
      end: 420,
      status: 'upcoming',
      streak: habitFixture().streak,
      week: habitFixture().week,
      slipping: false,
    })
  })
})

describe('toHabitBlocks', () => {
  it('gives a block that does not exist today no times', () => {
    const blocks = toHabitBlocks(todayFixture())
    expect(blocks[1]).toEqual({ name: 'after_fajr', start: 285, end: 725 })
    expect(blocks[8]).toEqual({ name: 'before_isha', start: null, end: null })
  })
})

describe('checkedNow', () => {
  it('records a check after the window as late, otherwise done', () => {
    expect(checkedNow(habitFixture({ status: 'missed' })).status).toBe('late')
    expect(checkedNow(habitFixture({ status: 'now' })).status).toBe('done')
    expect(checkedNow(habitFixture({ status: 'upcoming' })).status).toBe('done')
  })
})

describe('habitWindow', () => {
  it('starts with an after block and ends with a before block, never longer than it', () => {
    expect(
      habitWindow({ name: 'after_fajr', start: 285, end: 725 }, 30),
    ).toEqual({ start: 285, end: 315 })
    expect(
      habitWindow({ name: 'before_asr', start: 950, end: 1010 }, 90),
    ).toEqual({ start: 950, end: 1010 })
    expect(
      habitWindow({ name: 'before_asr', start: 950, end: 1010 }, 30),
    ).toEqual({ start: 980, end: 1010 })
    expect(
      habitWindow({ name: 'before_isha', start: null, end: null }, 30),
    ).toBeNull()
  })
})
