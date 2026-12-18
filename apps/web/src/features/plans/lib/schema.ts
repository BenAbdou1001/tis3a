import {
  FOCUS_POINTS,
  GOAL_MIN_LENGTH,
  SCHEDULE_MODES,
  SWATCHES,
} from '@tis3a/contracts'
import { z } from 'zod'
import { totalPoints } from './allocation'

export const GOAL_MAX_LENGTH = 200
export const AREA_NAME_MAX_LENGTH = 40

// Messages are catalogue keys (forms-and-tables §1). The server checks the same rules again on save.
export const planFormSchema = z.object({
  goalText: z
    .string()
    .trim()
    .min(GOAL_MIN_LENGTH, 'plans.goal.tooShort')
    .max(GOAL_MAX_LENGTH),
  goalTaskIds: z.array(z.string()),
  newGoalTasks: z.array(z.string()),
  points: z
    .record(z.string(), z.number().int().min(0).max(FOCUS_POINTS))
    .refine(
      (points) => totalPoints(points) === FOCUS_POINTS,
      'plans.points.notNine',
    ),
  drafts: z.array(
    z.object({
      key: z.string(),
      name: z
        .string()
        .trim()
        .min(1, 'plans.points.unnamed')
        .max(AREA_NAME_MAX_LENGTH),
      swatch: z.enum(SWATCHES),
    }),
  ),
  scheduleMode: z.enum(SCHEDULE_MODES),
})
