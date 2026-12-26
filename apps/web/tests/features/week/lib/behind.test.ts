import { describe, expect, it } from 'vitest'
import { behindArea } from '@/features/week/lib/behind'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { planFixture } from '../../../mocks/fixtures/plans'
import {
  weekAreaFixture,
  weekBlockFixture,
  weekDtoFixture,
} from '../../../mocks/fixtures/weeks'
import { weekViewFixture } from '../../../mocks/week-view'

// Wednesday, once its block of 13:00 to 15:00 is over. A point is worth 2 h 07.
const clock = { today: '2026-12-16', minute: 900 }

/** `minutes` planned every day on Study, which has `logged` of work. */
const week = (
  minutes: number,
  logged: number,
  block: Parameters<typeof weekBlockFixture>[0] = {},
) =>
  weekViewFixture({
    areas: [
      weekAreaFixture({ areaId: STUDY_ID, points: 3, loggedMinutes: logged }),
    ],
    days: weekDtoFixture().days.map((day) => ({
      ...day,
      blocks: [
        weekBlockFixture({
          areaId: STUDY_ID,
          plannedMinutes: minutes,
          ...block,
        }),
      ],
    })),
  })

describe('behindArea', () => {
  it('counts the planned times that are over, less all the work of the area', () => {
    expect(behindArea(week(60, 30), clock)).toMatchObject({
      area: { id: STUDY_ID },
      minutes: 150,
    })
    // Today's block still runs: 2 h, less than a point.
    expect(behindArea(week(60, 0), { ...clock, minute: 899 })).toBeNull()
    // Done at other times of the week.
    expect(behindArea(week(60, 60), clock)).toBeNull()
  })

  it('reads a divided day as the user divided it', () => {
    const division = {
      start: '13:00',
      parts: [{ areaId: WORK_ID, minutes: 120 }],
    }
    expect(behindArea(week(60, 0, { division }), clock)).toBeNull()
  })

  it('is silent without planned times, and once the week was rebalanced', () => {
    expect(
      behindArea(week(60, 0, { areaId: null, plannedMinutes: null }), clock),
    ).toBeNull()
    expect(
      behindArea(
        {
          ...week(60, 0),
          plan: weekViewFixture({
            plan: planFixture({
              goalTasks: [],
              rebalances: [
                {
                  effectiveDate: '2026-12-15',
                  appliedAt: '2026-12-15T09:00:00.000Z',
                  before: { [WORK_ID]: 6, [STUDY_ID]: 3 },
                  after: { [WORK_ID]: 7, [STUDY_ID]: 2 },
                },
              ],
            }),
          }).plan,
        },
        clock,
      ),
    ).toBeNull()
  })
})
