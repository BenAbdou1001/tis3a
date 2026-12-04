import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '@/features/app-shell'

export const Route = createFileRoute('/_app/insights')({
  component: () => <PlaceholderPage page="insights" />,
})
