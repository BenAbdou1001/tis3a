export const sessionsKeys = {
  all: ['sessions'] as const,
  list: (from: string, to: string) =>
    [...sessionsKeys.all, 'list', from, to] as const,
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
