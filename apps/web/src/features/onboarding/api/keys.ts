export const onboardingKeys = {
  all: ['onboarding'] as const,
  search: (term: string) => [...onboardingKeys.all, 'search', term] as const,
  preview: (lat: number, lng: number) =>
    [...onboardingKeys.all, 'preview', lat, lng] as const,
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
