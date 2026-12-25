export const authKeys = {
  all: ['auth'] as const,
  // The signed-in user. W1.3 adds its query options under this key.
  me: ['me'] as const,
  // Owned by onboarding: the server names cities in the language of the account.
  cities: ['onboarding', 'search'] as const,
}
