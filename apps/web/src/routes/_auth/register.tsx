import { createFileRoute } from '@tanstack/react-router'
import { RegisterPage } from '@/features/auth'
import { pageHead } from '@/shared/lib/head'

export const Route = createFileRoute('/_auth/register')({
  head: pageHead('auth.register.title'),
  component: RegisterPage,
})
