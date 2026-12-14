import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { LoginPage } from '@/features/auth'

// The API sends `?error=google` after a failed Google round trip; the api client sends `?expired=1`.
const loginSearch = z.object({
  error: z.literal('google').optional().catch(undefined),
  expired: z.literal([1, '1']).optional().catch(undefined),
})

export const Route = createFileRoute('/_auth/login')({
  validateSearch: loginSearch,
  component: LoginRoute,
})

function LoginRoute() {
  const { error, expired } = Route.useSearch()
  return (
    <LoginPage
      googleFailed={error === 'google'}
      expired={expired !== undefined}
    />
  )
}
