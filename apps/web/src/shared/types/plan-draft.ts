import type { ScheduleMode, Swatch } from '@tis3a/contracts'

/** An area the plan creates on save. `key` stands for it in `points` until it has an id. */
export interface DraftArea {
  key: string
  name: string
  swatch: Swatch
}

/** What the plan form holds while it is edited; the wrap-up keeps it between visits. */
export interface PlanFormValues {
  goalText: string
  goalTaskIds: string[]
  newGoalTasks: string[]
  /** Area id or draft key → points. */
  points: Record<string, number>
  drafts: DraftArea[]
  scheduleMode: ScheduleMode
}
