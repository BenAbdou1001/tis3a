import { z } from 'zod'
import { parseClockInput } from './time-input'

const clock = (message: string) =>
  z.string().refine((text) => parseClockInput(text) !== null, message)

/** The log form's own rules; times against each other, now and other sessions are `logProblem`'s (and the server's). */
export const logFormSchema = z.object({
  areaId: z.string().min(1, 'sessions.log.problems.areaRequired'),
  taskId: z.string(),
  date: z.iso.date(),
  preset: z.number().nullable(),
  start: clock('sessions.log.problems.startInvalid'),
  end: clock('sessions.log.problems.endInvalid'),
})
