export const settingsKeys = {
  all: ['settings'] as const,
  // The signed-in user: owned by auth, read here under the same key.
  me: ['me'] as const,
  blocks: () => [...settingsKeys.all, 'blocks'] as const,
  search: (term: string) => [...settingsKeys.all, 'search', term] as const,
  // Under `days` so a settings save that moves the times refreshes it with the other day queries.
  day: (date: string) => ['days', 'get', date] as const,
}

// Owned by other features; a settings save refreshes them (data-layer: "settings" row).
export const staleAfterSettings = [
  ['me'],
  ['days'],
  ['today'],
  ['plans', 'schedule'],
] as const

// A week-start change can move this week's bounds at once (no week planned from today on), and a day off moves its
// sessions: every week read refreshes.
export const staleAfterWeekChange = [['weeks'], ['plans'], ['habits']] as const
