import type { ReactNode } from 'react'
import { Outlet } from '@tanstack/react-router'
import type { AccountSession } from '../types'
import { TopBar } from './TopBar'

interface AppLayoutProps {
  /** Rendered in the top bar before quick add; TODO(W2.7): the route passes the live timer. */
  timer?: ReactNode
  /** The signed-in user for the account menu; the route reads it from the auth feature. */
  account?: AccountSession
}

// The signed-in shell; the session guard lives in the route's beforeLoad.
export function AppLayout({ timer, account }: AppLayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1248px] flex-col gap-6 px-4 pt-3 sm:px-6 sm:pt-4">
      <TopBar timer={timer} account={account} />
      <main id="main-content" className="flex flex-col gap-6 pb-6">
        <Outlet />
      </main>
    </div>
  )
}
