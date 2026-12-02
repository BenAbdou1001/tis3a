import { z } from 'zod'

/** An unset variable and an empty one mean the same. */
const optional = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional(),
)

// EXPO_PUBLIC_* only: the bundle is public. Expo inlines each variable when it is read by its full name.
const schema = z.object({
  EXPO_PUBLIC_API_URL: z.url().default('http://localhost:4000'),
  // Unset = Sentry / PostHog stay off and nothing is sent. A Sentry DSN and a PostHog key are public by design.
  EXPO_PUBLIC_SENTRY_DSN: optional,
  EXPO_PUBLIC_POSTHOG_KEY: optional,
})

export const env = schema.parse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
  EXPO_PUBLIC_POSTHOG_KEY: process.env.EXPO_PUBLIC_POSTHOG_KEY,
})
