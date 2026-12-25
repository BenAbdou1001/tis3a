import { describe, expect, it } from 'vitest'
import {
  toCreateRequest,
  toFormValues,
  toPlan,
  toPreviewDay,
} from '@/features/plans/api/mappers'
import type { PlanArea } from '@/features/plans/types'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { dayFixture, planFixture } from '../../../mocks/fixtures/plans'

const areas: PlanArea[] = [
  { id: WORK_ID, name: 'العمل', swatch: 'violet' },
  { id: STUDY_ID, name: 'الدراسة', swatch: 'slate' },
]

describe('toPreviewDay', () => {
  it('keeps the blocks that exist that day, with their type', () => {
    const day = toPreviewDay(dayFixture('2026-12-21'))
    expect(day.date).toBe('2026-12-21')
    expect(
      day.blocks
        .filter(({ type }) => type === 'focus')
        .map((block) => block.name),
    ).toEqual(['after_fajr', 'before_dhuhr', 'after_maghrib'])
  })
})

describe('toPlan', () => {
  it('maps points to an areaId → points record', () => {
    expect(toPlan(planFixture())).toEqual({
      weekStart: '2026-12-14',
      goal: 'إطلاق النسخة الأولى من الموقع',
      points: { [WORK_ID]: 6, [STUDY_ID]: 3 },
      mode: 'own',
    })
  })
})

describe('toFormValues', () => {
  it('starts with no points in first mode', () => {
    expect(toFormValues(areas, null).points).toEqual({
      [WORK_ID]: 0,
      [STUDY_ID]: 0,
    })
  })

  it("prefills this week's points and mode in next mode", () => {
    const values = toFormValues(areas, toPlan(planFixture()))
    expect(values.points).toEqual({ [WORK_ID]: 6, [STUDY_ID]: 3 })
    expect(values.scheduleMode).toBe('own')
    expect(values.goalText).toBe('')
  })
})

describe('toCreateRequest', () => {
  it('sends existing areas by id and drafts as new areas, trimmed', () => {
    expect(
      toCreateRequest('2026-12-21', areas, {
        goalText: '  إنهاء الفصل الأول  ',
        goalTaskIds: ['t1'],
        newGoalTasks: ['مراجعة'],
        points: { [WORK_ID]: 4, [STUDY_ID]: 0, 'draft-1': 5 },
        drafts: [{ key: 'draft-1', name: ' الرياضة ', swatch: 'ochre' }],
        scheduleMode: 'arrange',
      }),
    ).toEqual({
      weekStart: '2026-12-21',
      goalText: 'إنهاء الفصل الأول',
      goalTaskIds: ['t1'],
      newGoalTasks: ['مراجعة'],
      points: [
        { areaId: WORK_ID, points: 4 },
        { areaId: STUDY_ID, points: 0 },
      ],
      newAreas: [{ name: 'الرياضة', points: 5 }],
      scheduleMode: 'arrange',
    })
  })
})
