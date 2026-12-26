import type {
  Block,
  BlockSettingDto,
  BlockType,
  Prayer,
  ScheduleMode,
  Swatch,
  Weekday,
} from '@tis3a/contracts'
import type { Week } from '@/shared/lib/week'

export type { DraftArea, PlanFormValues } from '@/shared/types'

/** `first`: this week, planned on its own page; `next`: the week after, planned inside the wrap-up. */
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
  thisWeek: boolean
}

/** A block of one day of the week being planned. */
export interface PreviewBlock {
  name: Block
  start: string
  end: string
  durationMinutes: number
}

/** One day of the week being planned: its prayers and the blocks that exist that day, in day order. */
export interface PreviewDay {
  date: string
  prayers: { name: Prayer; time: string }[]
  blocks: (PreviewBlock & { type: BlockType })[]
  /** A day without focus: all rest, whatever the block settings say. */
  off?: boolean
}

/** The user's local date and time (`HH:MM`): what is before them is not planned any more. */
export interface PlanNow {
  date: string
  time: string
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
  /** The day the user chose for weeks to start on, applied yet or not. */
  weekStartDow: Weekday
  areas: PlanArea[]
  tasks: PlanTask[]
  /** The target of this week: a share of the user's weekly one in a short week. */
  weeklyTargetMinutes: number
  days: PreviewDay[]
  /** Focus or rest for each of the ten blocks. */
  blocks: BlockSettingDto[]
  now: PlanNow
  /** The plan of the week before; `null` without one (the user's first). */
  previous: Plan | null
}
