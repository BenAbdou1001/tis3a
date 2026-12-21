import type { CalcMethod } from '@tis3a/contracts'

export const onboardingKeys = {
  all: ['onboarding'] as const,
  search: (term: string) => [...onboardingKeys.all, 'search', term] as const,
  reverse: (lat: number, lng: number) =>
    [...onboardingKeys.all, 'reverse', lat, lng] as const,
  preview: (lat: number, lng: number, timezone: string, method: CalcMethod) =>
    [...onboardingKeys.all, 'preview', lat, lng, timezone, method] as const,
  // The signed-in user: owned by auth; finishing onboarding writes the user it returns under the same key.
  me: ['me'] as const,
}

// Owned by other features; a settings save refreshes them (data-layer: "settings" row).
export const staleAfterSettings = [
  ['me'],
  ['days'],
  ['today'],
  ['plans', 'schedule'],
] as const
