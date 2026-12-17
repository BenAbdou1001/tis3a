import type { ScheduleMode } from './shared.js'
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
