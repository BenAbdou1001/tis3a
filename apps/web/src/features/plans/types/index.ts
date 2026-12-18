import type { Block, ScheduleMode, Swatch } from '@tis3a/contracts'

/** `first` in onboarding; `next` in the wrap-up: points prefilled from this week, its goal shown faded. */
export type PlanFormMode = 'first' | 'next'

/** An area as the plan form needs it: its dot and name. */
export interface PlanArea {
  id: string
  name: string
  swatch: Swatch
}

/** An open task the goal can pick. */
export interface PlanTask {
  id: string
  title: string
  areaId: string
}

/** A focus block of one day of the week being planned. */
export interface PreviewBlock {
  name: Block
  start: string
  end: string
  durationMinutes: number
}

/** One day of the week being planned, with its focus blocks in day order. */
export interface PreviewDay {
  date: string
  focusBlocks: PreviewBlock[]
}

/** The plan of a week, as the form reads the previous one. */
export interface Plan {
  weekStart: string
  goal: string
  /** areaId → points. */
  points: Record<string, number>
  mode: ScheduleMode
}

/** An area the plan creates on save. `key` stands for it in `points` until it has an id. */
export interface DraftArea {
  key: string
  name: string
  swatch: Swatch
}

/** One row of the points list and the preview: an area, or a draft (by its key). */
export interface PlanRow {
  key: string
  name: string
  swatch: Swatch
  draft: boolean
}

export interface PlanFormValues {
  goalText: string
  goalTaskIds: string[]
  newGoalTasks: string[]
  /** Area id or draft key → points. */
  points: Record<string, number>
  drafts: DraftArea[]
  scheduleMode: ScheduleMode
}

/** Everything the form needs before it can render. */
export interface PlanFormData {
  areas: PlanArea[]
  tasks: PlanTask[]
  weeklyTargetMinutes: number
  days: PreviewDay[]
  /** The plan of the week before, in `next` mode. */
  previous: Plan | null
}
