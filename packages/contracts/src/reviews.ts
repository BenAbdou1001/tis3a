import type { PlanCreateRequest, PlanDto } from './plans.js'
import type { Verdict } from './shared.js'

/**
 * Body of POST /v1/reviews/complete/:weekStart. `carryTaskIds` are open this-week tasks that stay in the week (422
 * `reviews.carryInvalid` for any other id); every other open this-week task leaves the week but stays in its area.
 * `nextPlan` is the `PlanCreateRequest` of the week after (422 `plans.weekInvalid` for another week, and every
 * `plans.*` error of plan creation); when that week was already planned (planning early), its plan is kept, `nextPlan`
 * is not used and the plan's goal tasks stay in the week. All or nothing, once per week (409 `reviews.alreadyCompleted`); 404
 * `plans.notFound` when the week has no plan.
 */
export interface ReviewCompleteRequest {
  verdict: Verdict
  carryTaskIds: string[]
  nextPlan: PlanCreateRequest
}

/**
 * Response of POST /v1/reviews/complete/:weekStart. `mismatchHint` is `true` when the verdict is `achieved` with an
 * open goal task, or `not` with every goal task done.
 */
export interface ReviewDto {
  /** `YYYY-MM-DD`. */
  weekStart: string
  verdict: Verdict
  carriedTaskIds: string[]
  droppedTaskIds: string[]
  /** ISO timestamp. */
  completedAt: string
  mismatchHint: boolean
  nextPlan: PlanDto
}
