export const plansKeys = {
  all: ['plans'] as const,
  week: (weekStart: string) => [...plansKeys.all, 'week', weekStart] as const,
  // The form's own copy of the areas, under `plans`: an area save (which invalidates `['plans']`) refreshes it.
  areas: () => [...plansKeys.all, 'areas'] as const,
  // Under `tasks`, so a task change (which invalidates `['tasks']`) refreshes the goal-task list.
  openTasks: ['tasks', 'open'] as const,
  // Under `days`, so a settings change (which invalidates `['days']`) refreshes the preview.
  days: (from: string, to: string) => ['days', 'range', from, to] as const,
  // Focus or rest per block: owned by settings, read here under the same key for the calendar.
  blocks: ['settings', 'blocks'] as const,
  // The signed-in user: owned by auth, read here under the same key for the weekly target.
  me: ['me'] as const,
}

// A plan save creates areas and tasks too (data-layer: "plan create" and "area save" rows).
export const staleAfterPlanCreate = [
  ['plans'],
  ['today'],
  ['weeks'],
  ['areas'],
  ['tasks'],
] as const

// Focus or rest for a block moves the days (data-layer: "settings" row).
export const staleAfterBlocks = [
  ['days'],
  ['today'],
  ['plans', 'schedule'],
] as const

// A week-start change moves the bounds of the weeks (data-layer: "settings" row).
export const staleAfterWeekStart = [
  ['plans'],
  ['today'],
  ['weeks'],
  ['habits'],
] as const

// A rebalance moves the plan, Today's recommendation and the week (data-layer: "plan create/rebalance" row).
export const staleAfterRebalance = [['plans'], ['today'], ['weeks']] as const
