import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { LoginPage, isLocalPath, redirectSignedIn } from '@/features/auth'

// `next` is where the guard turned the visitor away; anything but a path on this site is dropped.
// The API sends `?error=google` after a failed Google round trip; the api client sends `?expired=1`.
const loginSearch = z.object({
  error: z.literal('google').optional().catch(undefined),
  expired: z.literal([1, '1']).optional().catch(undefined),
  next: z.string().refine(isLocalPath).optional().catch(undefined),
})

export const Route = createFileRoute('/_auth/login')({
  validateSearch: loginSearch,
  beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  component: LoginRoute,
})

function LoginRoute() {
  const { error, expired, next } = Route.useSearch()
  return (
    <LoginPage
      googleFailed={error === 'google'}
      expired={expired !== undefined}
      next={next}
    />
  )
}
