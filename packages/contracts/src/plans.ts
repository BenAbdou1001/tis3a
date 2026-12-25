import type { Block, ScheduleMode } from './shared.js'
import type { TaskDto } from './tasks.js'

export const PLAN_STATUSES = ['active', 'wrapped'] as const
export type PlanStatus = (typeof PLAN_STATUSES)[number]

/** An area's points this week and the minutes they plan: `round(points ÷ 9 × weekly target ÷ 30) × 30`. */
export interface PlanPointsDto {
  areaId: string
  points: number
  plannedMinutes: number
}

/** A rebalance of the week (A3.2): from `effectiveDate` on, `after` replaces `before` (areaId → points). */
export interface PlanRebalanceDto {
  /** `YYYY-MM-DD`. */
  effectiveDate: string
  /** ISO timestamp. */
  appliedAt: string
  before: Record<string, number>
  after: Record<string, number>
}

/** A week plan. Response of GET /v1/plans/get/:weekStart (`null` without a plan) and POST /v1/plans/create. */
export interface PlanDto {
  /** `YYYY-MM-DD`, the user's week-start day. */
  weekStart: string
  goalText: string
  /** In the order they were picked, then the new ones. */
  goalTasks: TaskDto[]
  /** One entry per area of the plan, 0-point areas included. */
  points: PlanPointsDto[]
  scheduleMode: ScheduleMode
  status: PlanStatus
  /** Oldest first. */
  rebalances: PlanRebalanceDto[]
}

/**
 * Body of POST /v1/plans/create. `weekStart` is the start of this or next week (422 `plans.weekOver` when past,
 * `plans.weekInvalid` otherwise). `points` and `newAreas` together total exactly 9 (422 `plans.pointsNotNine`);
 * `goalText` has at least 10 characters (422 `plans.goalTooShort`). New goal tasks go to the area with the most points
 * (first listed wins a tie). One plan per week (409 `plans.alreadyExists`).
 */
export interface PlanCreateRequest {
  weekStart: string
  goalText: string
  goalTaskIds: string[]
  newGoalTasks: string[]
  points: { areaId: string; points: number }[]
  newAreas: { name: string; points: number }[]
  scheduleMode: ScheduleMode
}

/**
 * Body of POST /v1/plans/rebalance/:weekStart; the response is the updated `PlanDto`. Only the current week (422
 * `plans.weekOver` when past, `plans.weekInvalid` otherwise; 404 `plans.notFound` without a plan or for an unknown
 * area). `points` total exactly 9 (422 `plans.pointsNotNine`) and differ from the current points (422
 * `plans.rebalanceUnchanged`). Plan areas left out drop to 0. Applies from the user's today; earlier days keep theirs.
 */
export interface PlanRebalanceRequest {
  points: { areaId: string; points: number }[]
}

/**
 * One block of a scheduled day in local `HH:MM`. Arrange: the area a focus block has a session of and its length, which
 * can be shorter than the block; both `null` where nothing is placed.
 */
export interface ScheduleBlockDto {
  name: Block
  start: string
  end: string
  areaId: string | null
  plannedMinutes: number | null
}

/** An area's planned minutes still to do this week. */
export interface ScheduleMinutesLeftDto {
  areaId: string
  minutes: number
}

/**
 * Response of GET /v1/plans/schedule/:weekStart (404 `plans.notFound` without a plan). Seven days from `weekStart`,
 * each with its existing blocks. Arrange: sessions that add up to each area's planned minutes. Own: every `areaId`
 * is `null` and `minutesLeft` lists each area of the plan (`null` in arrange).
 */
export interface ScheduleDto {
  weekStart: string
  scheduleMode: ScheduleMode
  days: { date: string; blocks: ScheduleBlockDto[] }[]
  minutesLeft: ScheduleMinutesLeftDto[] | null
}
