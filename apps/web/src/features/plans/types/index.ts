import type { Block, ScheduleMode, Swatch } from '@tis3a/contracts'
import type { Week } from '@/shared/lib/week'

export type { DraftArea, PlanFormValues } from '@/shared/types'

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

/** One row of the points list and the preview: an area, or a draft (by its key). */
export interface PlanRow {
  key: string
  name: string
  swatch: Swatch
  draft: boolean
}

/** Everything the form needs before it can render. */
export interface PlanFormData {
  week: Week
  areas: PlanArea[]
  tasks: PlanTask[]
  /** The target of this week: a share of the user's weekly one in a short week. */
  weeklyTargetMinutes: number
  days: PreviewDay[]
  /** The plan of the week before, in `next` mode. */
  previous: Plan | null
}
