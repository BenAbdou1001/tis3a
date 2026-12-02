import { Outlet, createFileRoute } from '@tanstack/react-router'
import { AppSidebar } from '@/shared/components/common/AppSidebar'

// Dashboard shell. The auth/access guard (beforeLoad) is added when auth is built.
export const Route = createFileRoute('/dashboard')({
  component: DashboardLayout,
})

function DashboardLayout() {
  return (
    <div className="flex min-h-dvh">
      <AppSidebar />
      <main id="main-content" className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
