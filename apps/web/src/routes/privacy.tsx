import { createFileRoute } from '@tanstack/react-router'
import { PrivacyPage, privacyHead } from '@/features/legal'

export const Route = createFileRoute('/privacy')({
  head: privacyHead,
  component: PrivacyPage,
})
