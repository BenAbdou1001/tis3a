export const insightsKeys = {
  // Under `weeks`: a timer, session, task, plan or area change (which invalidates `['weeks']`) refreshes the figures.
  // A habit check invalidates `['habits']` only; the figures catch up within the default staleTime.
  get: (from: string, to: string) => ['weeks', 'insights', from, to] as const,
  // Owned by auth; read here under the same key for the week start.
  me: ['me'] as const,
  // Owned by today; read here under the same key for the user's local date, as the server counts it.
  today: ['today'] as const,
  // Owned by habits; read here under the same key for names and dots.
  habits: ['habits', 'list'] as const,
}
