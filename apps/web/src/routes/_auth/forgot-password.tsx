import { createFileRoute } from '@tanstack/react-router'
import { ForgotPasswordPage } from '@/features/auth'
import { pageHead } from '@/shared/lib/head'

export const Route = createFileRoute('/_auth/forgot-password')({
  head: pageHead('auth.forgot.title'),
  component: ForgotPasswordPage,
})
