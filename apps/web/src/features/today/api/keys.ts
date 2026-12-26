export const todayKeys = {
  all: ['today'] as const,
  // Under `tasks`, as the other features keep them: an area or task save (which invalidates `['tasks']`) refreshes both.
  areas: ['tasks', 'areas'] as const,
  tasks: ['tasks', 'all'] as const,
  // Owned by sessions (the top bar's timer); written here so both show the same timer at once.
  timer: ['sessions', 'timer'] as const,
  // Owned by week: a week read holds the blocks of its days.
  weeks: ['weeks', 'get'] as const,
  /** Mutation key: the changes to the blocks of a day. */
  divide: ['today', 'divide'] as const,
  // The signed-in user: owned by auth, read here under the same key for the week start.
  me: ['me'] as const,
  // Owned by plans; read here under the same key, so a wrap-up (which invalidates `['plans']`) hides the card.
  plan: (weekStart: string) => ['plans', 'week', weekStart] as const,
  // Owned by wrapup; read here under the same key, for the week just wrapped up.
  recap: (weekStart: string) => ['weeks', 'recap', weekStart] as const,
}

// A new area or task moves what these show (data-layer: "area save" and "task create" rows).
export const staleAfterCreate = [
  ['areas'],
  ['tasks'],
  ['plans'],
  ['weeks'],
] as const
// A divided block moves its day (data-layer: "divide a block" row).
export const staleAfterDivide = [['today'], ['weeks']] as const
// A timer change moves what these show (data-layer: "timer start/pause/resume/stop" row).
export const staleAfterTimer = [
  ['sessions', 'timer'],
  ['today'],
  ['weeks'],
] as const
// Beyond the row: a start moves its task to in progress; a stop also saves a session.
export const staleAfterTimerStart = [...staleAfterTimer, ['tasks']] as const
export const staleAfterTimerStop = [
  ...staleAfterTimerStart,
  ['sessions'],
] as const
