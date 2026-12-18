import type { CalcMethod } from '@tis3a/contracts'

export const onboardingKeys = {
  all: ['onboarding'] as const,
  search: (term: string) => [...onboardingKeys.all, 'search', term] as const,
  reverse: (lat: number, lng: number) =>
    [...onboardingKeys.all, 'reverse', lat, lng] as const,
  preview: (lat: number, lng: number, timezone: string, method: CalcMethod) =>
    [...onboardingKeys.all, 'preview', lat, lng, timezone, method] as const,
  // The signed-in user: owned by auth, read here under the same key for the timezone and week start.
  me: ['me'] as const,
  // A week's plan: owned by plans, read here under the same key, so the plan save (which invalidates `['plans']`) refreshes it.
  plan: (weekStart: string) => ['plans', 'week', weekStart] as const,
}

// Owned by other features; a settings save refreshes them (data-layer: "settings" row).
export const staleAfterSettings = [
  ['me'],
  ['days'],
  ['today'],
  ['plans', 'schedule'],
] as const
