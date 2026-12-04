import { Outlet } from '@tanstack/react-router'
import { TopBar } from './TopBar'

// The signed-in shell. TODO(W1.3): the session guard lives in the route's beforeLoad.
export function AppLayout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1248px] flex-col gap-6 px-4 py-2 sm:px-6">
      <TopBar />
      <main id="main-content" className="flex flex-col gap-6 pb-6">
        <Outlet />
      </main>
    </div>
  )
}
