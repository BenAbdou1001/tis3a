export const weekKeys = {
  // `weeks`, as the data-layer table names it: timer, session, task and plan changes invalidate it.
  all: ['weeks'] as const,
  week: (weekStart: string) => [...weekKeys.all, 'get', weekStart] as const,
  // Under `tasks`, as the other features keep them: an area or task save (which invalidates `['tasks']`) refreshes it.
  areas: ['tasks', 'areas'] as const,
  // The signed-in user: owned by auth, read here under the same key for the week start.
  me: ['me'] as const,
  // Owned by plans; read here under the same key, so a wrap-up (which invalidates `['plans']`) hides the strip.
  plan: (weekStart: string) => ['plans', 'week', weekStart] as const,
}

// A task change moves the plan, Today and the week (data-layer: "task create/update/delete" row).
export const staleAfterTask = [['tasks'], ['today'], ['weeks']] as const
