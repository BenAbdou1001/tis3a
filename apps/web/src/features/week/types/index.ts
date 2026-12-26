import type {
  Block,
  BlockType,
  PlanStatus,
  Prayer,
  Swatch,
  TaskState,
} from '@tis3a/contracts'

/** A task as the plan lists it; the shape the task editor takes (tasks feature), plus its derived state. */
export interface WeekTask {
  id: string
  title: string
  /** Empty when the task has none. */
  notes: string
  areaId: string
  subCategoryId: string | null
  thisWeek: boolean
  isGoal: boolean
  done: boolean
  state: TaskState
}

/** An active area, in the user's order. */
export interface WeekAreaName {
  id: string
  name: string
  swatch: Swatch
}

export interface WeekArea extends WeekAreaName {
  /** 0 for an area outside the plan with work or tasks done this week. */
  points: number
  plannedMinutes: number
  loggedMinutes: number
  /** Oldest first. */
  tasks: WeekTask[]
}

export interface WeekRebalance {
  /** `YYYY-MM-DD`: the local day it applied from. */
  effectiveDate: string
  /** Only the areas whose points moved. */
  changes: { areaId: string; name: string; before: number; after: number }[]
}

export interface WeekPlan {
  goal: string
  /** `active` until the week is wrapped up. */
  status: PlanStatus
  goalTasks: WeekTask[]
  /** Oldest first. */
  rebalances: WeekRebalance[]
}

/** GET /v1/weeks/get/:weekStart joined with the area list, as the page reads it. */
export interface WeekView {
  /** `YYYY-MM-DD`. */
  weekStart: string
  isCurrent: boolean
  isPast: boolean
  plan: WeekPlan | null
  targetMinutes: number
  loggedMinutes: number
  /** The plan's areas in plan order, then the others with work or tasks done this week. */
  areas: WeekArea[]
  /** Every active area: what a period, a note or a point can go to. */
  allAreas: WeekAreaName[]
  /** The days of the week: 7, fewer in the short week before a week-start change. */
  days: WeekDay[]
}

/** A session as the calendar draws it; the shape the session dialog (sessions feature) takes. */
export interface WeekSession {
  id: string
  areaId: string
  /** `null` once the area is archived. */
  areaName: string | null
  taskTitle: string | null
  /** `YYYY-MM-DD`. */
  date: string
  /** Minutes since local midnight, `end` excluded. */
  start: number
  end: number
  minutes: number
  block: Block
  /** Absent once the area is archived. */
  swatch?: Swatch
}

/** A block of a day that exists, in minutes since local midnight. */
export interface WeekBlock {
  name: Block
  start: number
  end: number
  type: BlockType
  /** The area the plan places a session of in it, and its length; else `null`. */
  areaId: string | null
  plannedMinutes: number | null
  /** How the user divided it that day, else `null`: it goes before `type` and `areaId`. */
  division: {
    start: number
    /** In a row from `start`; `areaId: null` is rest, the time after the last one is open. */
    parts: { areaId: string | null; minutes: number }[]
  } | null
}

export interface WeekDay {
  /** `YYYY-MM-DD`. */
  date: string
  /** Adhans in minutes since local midnight. */
  prayers: { name: Prayer; minute: number }[]
  blocks: WeekBlock[]
  /** Oldest first. */
  sessions: WeekSession[]
}

/** Now, at the user's place. */
export interface WeekClock {
  /** `YYYY-MM-DD`. */
  today: string
  /** Minutes since local midnight. */
  minute: number
}

/** What the rebalance (plans feature) needs from the page. */
export interface WeekRebalanceInput {
  weekStart: string
  /** `YYYY-MM-DD` of the week's last day. */
  lastDay: string
  targetMinutes: number
  /** The plan's areas in plan order, then every other active area. */
  areas: (WeekAreaName & {
    points: number
    loggedMinutes: number
    inPlan: boolean
  })[]
}

/** What the rebalance tells the page. */
export interface WeekRebalanceActions {
  onClose: () => void
  onNewArea: () => void
  /** The first visit practises it: where its bar stands, and the way out. */
  guide?: { slot: HTMLElement | null; onLater: () => void }
}

/** What the start button (today feature) needs from the page. */
export interface WeekStartInput {
  areas: WeekAreaName[]
  /** The area in view; `null`: the user chooses one. */
  areaId: string | null
  /** Another button matters more today. */
  quiet: boolean
  className: string
}

/** What the notes (notes feature) need from the page. */
export interface WeekNotesInput {
  areas: WeekAreaName[]
  /** The area in view; `null`: the notes of no area. */
  areaId: string | null
}

/** What the panel of a period (today feature) needs from the page. */
export interface WeekPeriodInput {
  date: string
  name: Block
  /** The block while something of it is left to plan, else `null`. */
  block: WeekBlock | null
  minute: number
  areas: WeekAreaName[]
  sessions: WeekSession[]
  onSession: (id: string) => void
  onLog?: () => void
}
