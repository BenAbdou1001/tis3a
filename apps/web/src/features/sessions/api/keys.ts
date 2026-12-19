export const sessionsKeys = {
  all: ['sessions'] as const,
  list: (from: string, to: string) =>
    [...sessionsKeys.all, 'list', from, to] as const,
  timer: ['sessions', 'timer'] as const,
  // Owned by today; the top bar's stop clears its timer at once.
  today: ['today'] as const,
  // Owned by auth; read here for the timezone and the first day of the week.
  me: ['me'] as const,
  // The same list the task editor reads, under `tasks`: an area or task change refreshes it.
  areas: ['tasks', 'areas'] as const,
  openTasks: ['tasks', 'open'] as const,
  // Under `days`, so a settings change (which invalidates `['days']`) refreshes it.
  day: (date: string) => ['days', 'get', date] as const,
}

// data-layer: "session create/delete/restore" row.
export const staleAfterSessionChange = [
  ['sessions'],
  ['today'],
  ['weeks'],
  ['tasks'],
] as const

// data-layer: "timer start/pause/resume/stop" row, plus `['sessions']` and `['tasks']`: a stop saves a session and
// moves its task (as Today's own timer actions).
export const staleAfterTimerStop = [
  ['sessions'],
  ['today'],
  ['weeks'],
  ['tasks'],
] as const

// data-layer: "task create/update/delete" row.
export const staleAfterTaskDone = [['tasks'], ['today'], ['weeks']] as const
