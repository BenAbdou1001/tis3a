export const notesKeys = {
  all: ['notes'] as const,
  lists: () => [...notesKeys.all, 'list'] as const,
  me: ['me'] as const,
}

// A note that becomes a task also moves what shows tasks (data-layer: "task create" row).
export const staleAfterNoteToTask = [
  notesKeys.all,
  ['tasks'],
  ['today'],
  ['weeks'],
] as const
