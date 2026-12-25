import type { ShareFormat } from '@tis3a/contracts'

export const wrapupKeys = {
  // Under `weeks`: a timer, session, task or plan change (which invalidates `['weeks']`) refreshes the recap.
  recap: (weekStart: string) => ['weeks', 'recap', weekStart] as const,
  share: (weekStart: string, format: ShareFormat) =>
    ['weeks', 'share', weekStart, format] as const,
  // Under `tasks`, as the other features keep them: an area or task save refreshes it.
  areas: ['tasks', 'areas'] as const,
  // The signed-in user: owned by auth, read here under the same key for the week start.
  me: ['me'] as const,
  // Owned by today; read here under the same key for the user's local date, as the server counts it.
  today: ['today'] as const,
  // Owned by plans; read here under the same key, so a wrap-up (which invalidates `['plans']`) moves the week on.
  plan: (weekStart: string) => ['plans', 'week', weekStart] as const,
}
