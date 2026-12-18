export const tasksKeys = {
  all: ['tasks'] as const,
  // The form's own copy of the areas list. Under `tasks`, so an area save (which invalidates `['tasks']`) refreshes it.
  areas: () => [...tasksKeys.all, 'areas'] as const,
}

// A task change moves what these show (data-layer: "task create/update/delete" row).
export const staleAfterTaskChange = [['tasks'], ['today'], ['weeks']] as const
