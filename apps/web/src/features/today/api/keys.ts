export const todayKeys = {
  all: ['today'] as const,
  // Under `tasks`, as the other features keep them: an area or task save (which invalidates `['tasks']`) refreshes both.
  areas: ['tasks', 'areas'] as const,
  tasks: ['tasks', 'all'] as const,
}
