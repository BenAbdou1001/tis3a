import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { BrandMark } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import { useQuickAddStore } from '@/shared/stores/quick-add-store'
import type { AccountSession } from '../types'
import { AccountMenu } from './AccountMenu'
import { NavTabs } from './NavTabs'

interface TopBarProps {
  /** The live timer. It belongs to the sessions feature, so the route fills this slot (features never import each other). */
  timer?: ReactNode
  account?: AccountSession
}

// Start: lockup · centre: tabs · end: timer, quick add, account. Source order is the tab order (RTL mirrors the layout).
export function TopBar({ timer, account }: TopBarProps) {
  const openQuickAdd = useQuickAddStore((state) => state.setOpen)
  return (
    <header className="grid min-h-14 grid-cols-[auto_1fr_auto] items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
      <Link
        to="/today"
        aria-label={t('shell.brand.home')}
        className="flex h-11 items-center gap-2.5 justify-self-start rounded-full sm:pe-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <BrandMark className="size-10" />
        <span className="hidden text-xl leading-none font-bold sm:inline">
          {t('brand.name')}
        </span>
      </Link>
      <div className="justify-self-center">
        <NavTabs />
      </div>
      {/* Wraps: below lg the timer takes a line of its own (it does not fit beside the tabs). */}
      <div className="flex flex-wrap items-center justify-end gap-1 justify-self-end sm:gap-2">
        {timer}
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={t('shell.quickAdd')}
          aria-haspopup="dialog"
          data-tour="add"
          onClick={() => openQuickAdd(true)}
          className="relative rounded-full after:absolute after:-inset-0.5 hover:bg-muted! hover:text-foreground"
        >
          <Plus className="size-5" aria-hidden="true" />
        </Button>
        <AccountMenu account={account} />
      </div>
    </header>
  )
}
