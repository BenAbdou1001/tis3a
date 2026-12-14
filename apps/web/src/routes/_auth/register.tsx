import { createFileRoute } from '@tanstack/react-router'
import { RegisterPage, redirectSignedIn } from '@/features/auth'

export const Route = createFileRoute('/_auth/register')({
  beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  component: RegisterPage,
})
