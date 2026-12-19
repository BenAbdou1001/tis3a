import { describe, expect, it } from 'vitest'
import {
  toCreateRequest,
  toFormValues,
  toTask,
  toTaskArea,
  toUpdateRequest,
} from '@/features/tasks/api/mappers'
import { areaFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { taskFixture } from '../../../mocks/fixtures/tasks'

describe('tasks mappers', () => {
  it('keeps what the form needs of an area', () => {
    expect(toTaskArea(areaFixture({ subCategories: [] }))).toEqual({
      id: WORK_ID,
      name: 'العمل',
      swatch: 'violet',
      subCategories: [],
    })
  })

  it('reads a task: notes as text, done from doneAt', () => {
    expect(
      toTask(taskFixture({ notes: null, doneAt: '2026-12-18T09:00:00Z' })),
    ).toMatchObject({ notes: '', done: true })
    expect(toTask(taskFixture()).done).toBe(false)
  })

  it('starts quick add in the first area, this week, not a goal', () => {
    expect(toFormValues(undefined, [toTaskArea(areaFixture())])).toEqual({
      title: '',
      notes: '',
      areaId: WORK_ID,
      subCategoryId: null,
      thisWeek: true,
      isGoal: false,
      done: false,
    })
  })

  it('starts quick add in the given area, else the first one', () => {
    const areas = [
      toTaskArea(areaFixture()),
      toTaskArea(areaFixture({ id: STUDY_ID, name: 'الدراسة' })),
    ]
    expect(toFormValues(undefined, areas, STUDY_ID).areaId).toBe(STUDY_ID)
    expect(toFormValues(undefined, areas, 'unknown').areaId).toBe(WORK_ID)
  })

  it('creates without empty notes or sub-category, trimmed', () => {
    expect(
      toCreateRequest({
        title: ' مهمة ',
        notes: '  ',
        areaId: STUDY_ID,
        subCategoryId: null,
        thisWeek: false,
        isGoal: true,
      }),
    ).toEqual({
      title: 'مهمة',
      areaId: STUDY_ID,
      thisWeek: false,
      isGoal: true,
    })
  })

  it('updates every field, clearing notes and sub-category with null', () => {
    const task = toTask(taskFixture())
    expect(
      toUpdateRequest({ ...task, notes: ' ', subCategoryId: null, done: true }),
    ).toEqual({
      title: 'كتابة صفحة الهبوط',
      notes: null,
      areaId: WORK_ID,
      subCategoryId: null,
      thisWeek: true,
      isGoal: false,
      done: true,
    })
  })
})
