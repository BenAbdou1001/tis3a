import { FOCUS_POINTS } from '@tis3a/contracts'

/** The steps of the first plan, in page order, and the control each one points at. */
export const GUIDE_STEPS = [
  { id: 'areas', target: '[data-guide="areas"] button', optional: false },
  {
    id: 'points',
    target:
      '[data-guide="points"] fieldset button:last-of-type:not([aria-disabled="true"])',
    optional: false,
  },
  { id: 'goal', target: '[data-guide="goal"]', optional: false },
  { id: 'rest', target: '[data-guide="rest"]', optional: true },
  { id: 'habit', target: '[data-guide="habits"] button', optional: true },
] as const

/** What the guide reads from the form. */
export interface GuideFacts {
  areas: number
  /** An area has no name yet. */
  unnamed: boolean
  /** The points given so far. */
  total: number
  goalShort: boolean
}

/** Whether everything asked up to this step is there; past the last step, whether the week can start. */
export const canGoOn = (
  step: number,
  { areas, unnamed, total, goalShort }: GuideFacts,
) =>
  areas > 0 &&
  !unnamed &&
  (step < 2 || total === FOCUS_POINTS) &&
  (step < 3 || !goalShort)
