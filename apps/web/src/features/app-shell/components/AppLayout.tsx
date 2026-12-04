import type { ReactNode } from 'react'
import { Outlet } from '@tanstack/react-router'
import { TopBar } from './TopBar'

interface AppLayoutProps {
  /** Rendered in the top bar before quick add; TODO(W2.7): the route passes the live timer. */
  timer?: ReactNode
}

// The signed-in shell. TODO(W1.3): the session guard lives in the route's beforeLoad.
export function AppLayout({ timer }: AppLayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1248px] flex-col gap-6 px-4 pt-3 sm:px-6 sm:pt-4">
      <TopBar timer={timer} />
      <main id="main-content" className="flex flex-col gap-6 pb-6">
        <Outlet />
      </main>
    </div>
  )
}
