import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { VerifyEmailPage } from '@/features/auth'
import { pageHead } from '@/shared/lib/head'

const verifySearch = z.object({
  token: z.string().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_auth/verify-email')({
  head: pageHead('auth.verify.banner'),
  validateSearch: verifySearch,
  component: VerifyEmailRoute,
})

function VerifyEmailRoute() {
  const { token } = Route.useSearch()
  return <VerifyEmailPage token={token} />
}
