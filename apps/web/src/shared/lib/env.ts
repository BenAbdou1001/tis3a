import { z } from 'zod'

/** An unset variable and an empty one mean the same. */
const optional = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().min(1).optional(),
)

const schema = z.object({
  VITE_API_URL: z.url().default('http://localhost:4000'),
  // Unset = Sentry / PostHog stay off and nothing is sent.
  VITE_SENTRY_DSN: optional,
  VITE_POSTHOG_KEY: optional,
  // PostHog ingestion host of that project (EU by default; https://us.i.posthog.com for a US Cloud project)
  VITE_POSTHOG_HOST: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.url().default('https://eu.i.posthog.com'),
  ),
})

export const env = schema.parse(import.meta.env)
