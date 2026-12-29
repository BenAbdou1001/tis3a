import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ResetPasswordPage } from '@/features/auth'
import { pageHead } from '@/shared/lib/head'

const resetSearch = z.object({
  token: z.string().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_auth/reset-password')({
  head: pageHead('auth.reset.title'),
  validateSearch: resetSearch,
  component: ResetPasswordRoute,
})

function ResetPasswordRoute() {
  const { token } = Route.useSearch()
  return <ResetPasswordPage token={token} />
}
