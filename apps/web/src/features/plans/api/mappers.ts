import type {
  AreaDto,
  DayDto,
  PlanCreateRequest,
  PlanDto,
  TaskDto,
} from '@tis3a/contracts'
import type {
  Plan,
  PlanArea,
  PlanFormValues,
  PlanTask,
  PreviewDay,
} from '../types'

export const toPlanArea = (dto: AreaDto): PlanArea => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
})

export const toPlanTask = (dto: TaskDto): PlanTask => ({
  id: dto.id,
  title: dto.title,
  areaId: dto.areaId,
})

/** Only the focus blocks that exist that day: the arrange preview places areas into them. */
export const toPreviewDay = (dto: DayDto): PreviewDay => ({
  date: dto.date,
  focusBlocks: dto.blocks
    .filter((block) => block.exists && block.type === 'focus')
    .map(({ name, start, end, durationMinutes }) => ({
      name,
      start,
      end,
      durationMinutes,
    })),
})

export const toPlan = (dto: PlanDto): Plan => ({
  weekStart: dto.weekStart,
  goal: dto.goalText,
  points: Object.fromEntries(dto.points.map((p) => [p.areaId, p.points])),
  mode: dto.scheduleMode,
})

/** `next` starts from this week's points (0 for an area added since); `first` from none. */
export const toFormValues = (
  areas: readonly PlanArea[],
  previous: Plan | null,
): PlanFormValues => ({
  goalText: '',
  goalTaskIds: [],
  newGoalTasks: [],
  points: Object.fromEntries(
    areas.map((area) => [area.id, previous?.points[area.id] ?? 0]),
  ),
  drafts: [],
  scheduleMode: previous?.mode ?? 'arrange',
})

/** Existing areas keep their ids; drafts become `newAreas` with their points. */
export const toCreateRequest = (
  weekStart: string,
  areas: readonly PlanArea[],
  values: PlanFormValues,
): PlanCreateRequest => ({
  weekStart,
  goalText: values.goalText.trim(),
  goalTaskIds: values.goalTaskIds,
  newGoalTasks: values.newGoalTasks,
  points: areas.map((area) => ({
    areaId: area.id,
    points: values.points[area.id] ?? 0,
  })),
  newAreas: values.drafts.map((draft) => ({
    name: draft.name.trim(),
    points: values.points[draft.key] ?? 0,
  })),
  scheduleMode: values.scheduleMode,
})
