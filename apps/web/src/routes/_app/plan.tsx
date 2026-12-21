import { createFileRoute } from '@tanstack/react-router'
import { PlanWeekPage } from '@/features/plans'

export const Route = createFileRoute('/_app/plan')({
  component: PlanWeekPage,
})
