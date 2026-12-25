import { FOCUS_POINTS } from '@tis3a/contracts'

export interface GuideStep {
  id: 'areas' | 'points' | 'goal' | 'rest' | 'habit' | 'again' | 'newGoal'
  /** The part of the page it is about, in page order: areas, points, goal, calendar, habits. */
  part: number
  /** The control it points at. */
  target: string
  optional: boolean
}

const PLUS =
  '[data-guide="points"] fieldset button:last-of-type:not([aria-disabled="true"])'

/** The steps of the first plan, in page order. */
export const GUIDE_STEPS: readonly GuideStep[] = [
  {
    id: 'areas',
    part: 1,
    target: '[data-guide="areas"] button',
    optional: false,
  },
  { id: 'points', part: 2, target: PLUS, optional: false },
  { id: 'goal', part: 3, target: '[data-guide="goal"]', optional: false },
  { id: 'rest', part: 4, target: '[data-guide="rest"]', optional: true },
  {
    id: 'habit',
    part: 5,
    target: '[data-guide="habits"] button',
    optional: true,
  },
]

/** The steps of the plan inside a first review: the points are there already, the page is known. */
export const REVIEW_STEPS: readonly GuideStep[] = [
  {
    id: 'again',
    part: 2,
    target: '[data-guide="points"] fieldset',
    optional: true,
  },
  { id: 'newGoal', part: 3, target: '[data-guide="goal"]', optional: false },
]

/** What the guide reads from the form. */
export interface GuideFacts {
  areas: number
  /** An area has no name yet. */
  unnamed: boolean
  /** The points given so far. */
  total: number
  goalShort: boolean
}

/** Whether everything asked up to this part of the page is there; past the last one, whether the week can start. */
export const canGoOn = (
  part: number,
  { areas, unnamed, total, goalShort }: GuideFacts,
) =>
  areas > 0 &&
  !unnamed &&
  (part < 2 || total === FOCUS_POINTS) &&
  (part < 3 || !goalShort)
