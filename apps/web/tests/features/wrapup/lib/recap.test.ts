import { describe, expect, it } from 'vitest'
import { toRecap } from '@/features/wrapup/api/mappers'
import { loggedBefore, recapFrom, summaryOf } from '@/features/wrapup/lib/recap'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { recapFixture } from '../../../mocks/fixtures/weeks'

const recap = toRecap(recapFixture(), areasFixture())
/** The same week with these hours: Work planned 12 h 30, Study 6 h 30. */
const withHours = (work: number, study: number) => ({
  ...recap,
  areas: recap.areas.map((area) => ({
    ...area,
    loggedMinutes: (area.id === WORK_ID ? work : study) * 60,
  })),
  loggedMinutes: (work + study) * 60,
})

describe('summaryOf', () => {
  it('names the area that took more and the one that got less', () => {
    expect(summaryOf(withHours(14, 2))).toMatchObject({
      kind: 'shift',
      over: { id: WORK_ID },
      under: { id: STUDY_ID },
    })
  })

  it('is close to the plan when nothing went over, or nothing far under', () => {
    expect(summaryOf(withHours(10, 2)).kind).toBe('close')
    expect(summaryOf(withHours(14, 6)).kind).toBe('close')
  })

  it('is kind to a small week before anything else', () => {
    expect(summaryOf({ ...withHours(2, 1), days: [] }).kind).toBe('small')
    expect(summaryOf({ ...recap, days: recap.days.slice(4) }).kind).toBe(
      'short',
    )
  })
})

describe('loggedBefore', () => {
  it('adds up the days before the one shown', () => {
    expect(loggedBefore(recap, 0)).toEqual({ [WORK_ID]: 0, [STUDY_ID]: 0 })
    expect(loggedBefore(recap, 1)).toEqual({ [WORK_ID]: 180, [STUDY_ID]: 0 })
    expect(loggedBefore(recap, 7)).toEqual({
      [WORK_ID]: 480,
      [STUDY_ID]: 120,
    })
  })
})

describe('recapFrom', () => {
  it('leaves out the empty days before a new user joined', () => {
    expect(recapFrom(recap, '2026-12-16').days.map(({ date }) => date)).toEqual(
      ['14', '15', '16', '17', '18', '19', '20'].map((d) => `2026-12-${d}`),
    )
    const empty = {
      ...recap,
      days: recap.days.map((day) => ({ ...day, minutes: 0 })),
    }
    expect(recapFrom(empty, '2026-12-18').days).toHaveLength(3)
  })
})
