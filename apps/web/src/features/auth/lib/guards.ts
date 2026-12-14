import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'
import { meQueryOptions } from '../api/queries'

/** `_app` guard: signed out goes to sign-in and comes back to `href`; a first-run user goes to onboarding. */
export async function requireOnboardedUser(
  queryClient: QueryClient,
  href: string,
): Promise<void> {
  const user = await queryClient.ensureQueryData(meQueryOptions())
  if (!user) {
    throw redirect({ to: '/login', search: { next: href } })
  }
  if (!user.onboarded) {
    // `/onboarding` is added by W1.4, so it is not in the typed route tree yet.
    throw redirect({ href: '/onboarding' })
  }
}

/** Public pages (`/`, sign-in, sign-up): a signed-in, onboarded user goes to Today. A failed lookup never blocks them. */
export async function redirectSignedIn(
  queryClient: QueryClient,
): Promise<void> {
  const user = await queryClient
    .ensureQueryData(meQueryOptions())
    .catch(() => null)
  if (user?.onboarded) {
    throw redirect({ to: '/today' })
  }
}
