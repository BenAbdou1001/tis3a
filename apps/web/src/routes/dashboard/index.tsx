import { createFileRoute } from '@tanstack/react-router'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { PageHeader } from '@/shared/components/common/PageHeader'

export const Route = createFileRoute('/dashboard/')({
  component: DashboardHome,
})

function DashboardHome() {
  return (
    <>
      <PageHeader title="الرئيسية" />
      <EmptyState
        title="لا شيء هنا بعد"
        description="تظهر الميزات هنا عند إضافتها."
      />
    </>
  )
}
