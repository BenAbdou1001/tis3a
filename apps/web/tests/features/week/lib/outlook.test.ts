import { describe, expect, it } from 'vitest'
import { weekOutlook } from '@/features/week/lib/outlook'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import {
  weekAreaFixture,
  weekBlockFixture,
  weekDtoFixture,
} from '../../../mocks/fixtures/weeks'
import { weekViewFixture } from '../../../mocks/week-view'

const clock = { today: '2026-12-16', minute: 600 }

/** The fixture week with `minutes` planned on Work every day from Thursday on. */
const arranged = (end: string) =>
  weekViewFixture({
    days: weekDtoFixture().days.map((day) => ({
      ...day,
      blocks:
        day.date > clock.today
          ? [weekBlockFixture({ areaId: WORK_ID, end })]
          : [],
    })),
  })

describe('weekOutlook', () => {
  it('says what is left, which areas wait, and the pace when nothing is arranged', () => {
    expect(weekOutlook(weekViewFixture(), null, clock)).toEqual({
      title: 'بقي 8 س',
      text: 'لم تبدأ بعد في: الدراسة. نحو 1 س 40 د كل يوم حتى الأحد تكفي لإتمامها.',
    })
  })

  it('names the nearest time of an area and says whether what is planned is enough', () => {
    // Work: 7 h 30 left, four days of 2 hours.
    expect(weekOutlook(arranged('15:00'), WORK_ID, clock)).toEqual({
      title: 'بقي 7 س 30 د',
      text: 'أقرب موعد: الخميس بعد الظهر. المواعيد القادمة تكفي لإتمامها.',
    })
    expect(weekOutlook(arranged('14:00'), WORK_ID, clock).text).toContain(
      'وما زال 3 س 30 د بلا موعد.',
    )
  })

  it('says a goal is reached', () => {
    const view = weekViewFixture({
      areas: [weekAreaFixture({ loggedMinutes: 750 })],
    })
    expect(weekOutlook(view, WORK_ID, clock)).toEqual({
      title: 'اكتملت الساعات',
      text: 'بلغت هدفك في هذا المجال.',
    })
  })

  it('says an area is outside the plan', () => {
    const view = weekViewFixture({
      areas: [weekAreaFixture({ areaId: STUDY_ID, points: 0 })],
    })
    expect(weekOutlook(view, STUDY_ID, clock)).toEqual({
      title: 'سجّلت 5 س',
      text: 'هذا المجال خارج خطة هذا الأسبوع.',
    })
  })

  it('only counts on a past week, and plans on a coming one', () => {
    expect(
      weekOutlook(
        weekViewFixture({ isCurrent: false, isPast: true }),
        null,
        clock,
      ),
    ).toEqual({ title: 'سجّلت 11 س', text: '' })
    expect(
      weekOutlook(weekViewFixture({ isCurrent: false }), null, clock),
    ).toEqual({ title: '19 س مخططة', text: '' })
  })

  it('has no pace on the last day', () => {
    expect(
      weekOutlook(weekViewFixture(), WORK_ID, {
        today: '2026-12-20',
        minute: 600,
      }).text,
    ).toBe('اليوم آخر أيام الأسبوع.')
  })
})
