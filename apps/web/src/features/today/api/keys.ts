export const todayKeys = {
  all: ['today'] as const,
  // Under `tasks`, as the other features keep them: an area or task save (which invalidates `['tasks']`) refreshes both.
  areas: ['tasks', 'areas'] as const,
  tasks: ['tasks', 'all'] as const,
  // Owned by sessions (the top bar's timer); written here so both show the same timer at once.
  timer: ['sessions', 'timer'] as const,
}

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
