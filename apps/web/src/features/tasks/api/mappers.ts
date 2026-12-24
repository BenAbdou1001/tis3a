import type {
  AreaDto,
  TaskCreateRequest,
  TaskDto,
  TaskUpdateRequest,
} from '@tis3a/contracts'
import type { Task, TaskArea, TaskFormValues } from '../types'

export const toTaskArea = (dto: AreaDto): TaskArea => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
  subCategories: dto.subCategories.map(({ id, name }) => ({ id, name })),
})

export const toTask = (dto: TaskDto): Task => ({
  id: dto.id,
  title: dto.title,
  notes: dto.notes ?? '',
  areaId: dto.areaId,
  subCategoryId: dto.subCategoryId,
  thisWeek: dto.thisWeek,
  isGoal: dto.isGoal,
  done: dto.doneAt !== null,
})

/** A new task starts in the first area, planned for this week (as in the prototype). */
export const toFormValues = (
  task: Task | undefined,
  areas: readonly TaskArea[],
  areaId?: string,
  isGoal = false,
): TaskFormValues =>
  task
    ? {
        title: task.title,
        notes: task.notes,
        areaId: task.areaId,
        subCategoryId: task.subCategoryId,
        thisWeek: task.thisWeek,
        isGoal: task.isGoal,
        done: task.done,
      }
    : {
        title: '',
        notes: '',
        areaId:
          areas.find((area) => area.id === areaId)?.id ?? areas[0]?.id ?? '',
        subCategoryId: null,
        thisWeek: true,
        isGoal,
        done: false,
      }

/** Create takes no `done`; Undo of a delete sends a done task's flag in a follow-up update. */
export const toCreateRequest = (
  values: Omit<TaskFormValues, 'done'>,
): TaskCreateRequest => {
  const notes = values.notes.trim()
  return {
    title: values.title.trim(),
    areaId: values.areaId,
    thisWeek: values.thisWeek,
    isGoal: values.isGoal,
    ...(notes ? { notes } : {}),
    ...(values.subCategoryId ? { subCategoryId: values.subCategoryId } : {}),
  }
}

/** Every field, so cleared notes and sub-category are sent as `null`. */
export const toUpdateRequest = (values: TaskFormValues): TaskUpdateRequest => ({
  title: values.title.trim(),
  notes: values.notes.trim() || null,
  areaId: values.areaId,
  subCategoryId: values.subCategoryId,
  thisWeek: values.thisWeek,
  isGoal: values.isGoal,
  done: values.done,
})
