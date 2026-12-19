import { describe, expect, it } from 'vitest'
import type { TimerClock } from '@/shared/lib/timer'
import { countdownEnd, elapsedSeconds, readout } from '@/shared/lib/timer'

/** Started 13:00 UTC (14:00 in Algiers), received when the server clock read 13:20. */
const timer = (
  overrides: Partial<Omit<TimerClock, 'pausedAt'>> & { pausedAt?: string } = {},
): TimerClock => ({
  startedAt: Date.parse('2026-06-18T13:00:00.000Z'),
  targetMinutes: null,
  pausedSeconds: 0,
  serverNow: Date.parse('2026-06-18T13:20:00.000Z'),
  ...overrides,
  pausedAt: overrides.pausedAt ? Date.parse(overrides.pausedAt) : null,
})
// Received at device time 1 000 000 ms; the device clock may differ from the server's, only its moves count.
const RECEIVED = 1_000_000

describe('elapsedSeconds', () => {
  it('counts from startedAt by the server clock, moved on by the device clock', () => {
    expect(elapsedSeconds(timer(), RECEIVED, RECEIVED)).toBe(20 * 60)
    expect(elapsedSeconds(timer(), RECEIVED, RECEIVED + 5_500)).toBe(
      20 * 60 + 5,
    )
  })

  it('takes away the paused seconds and stops at the pause', () => {
    const paused = timer({
      pausedAt: '2026-06-18T13:10:00.000Z',
      pausedSeconds: 120,
    })
    expect(elapsedSeconds(paused, RECEIVED, RECEIVED + 60_000)).toBe(8 * 60)
  })
})

describe('readout', () => {
  it('counts an open timer up', () => {
    expect(readout(timer(), 65)).toEqual({
      text: '01:05',
      over: false,
      progress: null,
    })
    expect(readout(timer(), 3725).text).toBe('1:02:05')
  })

  it('counts a countdown down, then over with a plus', () => {
    const countdown = timer({ targetMinutes: 60 })
    expect(readout(countdown, 20 * 60)).toEqual({
      text: '40:00',
      over: false,
      progress: 1 / 3,
    })
    expect(readout(countdown, 61 * 60 + 5)).toEqual({
      text: '+01:05',
      over: true,
      progress: 1,
    })
  })
})

describe('countdownEnd', () => {
  it('is null for an open timer', () => {
    expect(countdownEnd(timer(), 860, 860)).toBeNull()
  })

  it('ends at a fixed minute while running', () => {
    // Started 14:00 local, 1 h: ends 15:00 whatever the current minute.
    expect(countdownEnd(timer({ targetMinutes: 60 }), 14 * 60 + 20, 900)).toBe(
      15 * 60,
    )
  })

  it('moves on with the clock while paused', () => {
    const paused = timer({
      targetMinutes: 60,
      pausedAt: '2026-06-18T13:20:00.000Z',
    })
    // 40 min were left at the pause: from 14:30 it ends 15:10.
    expect(countdownEnd(paused, 14 * 60 + 20, 14 * 60 + 30)).toBe(15 * 60 + 10)
  })
})
