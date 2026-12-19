import type { ReactNode } from 'react'
import { Outlet } from '@tanstack/react-router'
import type { AccountSession } from '../types'
import { TopBar } from './TopBar'

interface AppLayoutProps {
  /** Rendered in the top bar before quick add: the live timer the route passes (sessions feature). */
  timer?: ReactNode
  /** The signed-in user for the account menu; the route reads it from the auth feature. */
  account?: AccountSession
  /** Under the top bar: the prayer reminder banner the route passes. */
  banner?: ReactNode
}

// The signed-in shell; the session guard lives in the route's beforeLoad.
export function AppLayout({ timer, account, banner }: AppLayoutProps) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1248px] flex-col gap-6 px-4 pt-3 sm:px-6 sm:pt-4">
      <TopBar timer={timer} account={account} />
      {banner}
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-col gap-6 pb-6 outline-none"
      >
        <Outlet />
      </main>
    </div>
  )
}
