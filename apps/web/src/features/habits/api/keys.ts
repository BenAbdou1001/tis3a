export const habitsKeys = {
  all: ['habits'] as const,
  lists: () => [...habitsKeys.all, 'list'] as const,
  history: (id: string) => [...habitsKeys.all, 'history', id] as const,
  // Owned by today; read here under the same key for today's block times (the editor's block select and preview).
  today: ['today'] as const,
}

// data-layer: "habit check/undo/save" row.
export const staleAfterHabit = [habitsKeys.all, habitsKeys.today] as const
