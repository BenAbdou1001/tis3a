export const weekKeys = {
  // `weeks`, as the data-layer table names it: timer, session, task and plan changes invalidate it.
  all: ['weeks'] as const,
  week: (weekStart: string) => [...weekKeys.all, 'get', weekStart] as const,
  // Under `tasks`, as the other features keep them: an area or task save (which invalidates `['tasks']`) refreshes it.
  areas: ['tasks', 'areas'] as const,
  // Owned by habits; read here under the same key, so a check refreshes the dots.
  habits: ['habits', 'list'] as const,
  // Owned by settings; read here under the same key, so a Focus/Rest change refreshes "When you focus".
  blocks: ['settings', 'blocks'] as const,
  // Under `days`, so a settings change (which invalidates `['days']`) redraws the focus bands.
  days: (from: string, to: string) => ['days', 'range', from, to] as const,
  // The signed-in user: owned by auth, read here under the same key for the week start.
  me: ['me'] as const,
}

// A task change moves the plan, Today and the week (data-layer: "task create/update/delete" row).
export const staleAfterTask = [['tasks'], ['today'], ['weeks']] as const
