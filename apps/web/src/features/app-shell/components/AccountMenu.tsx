import { Link, useNavigate } from '@tanstack/react-router'
import { Compass, LogOut, Settings2, User } from 'lucide-react'
import { UserAvatar } from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { MENU_ROW } from '../lib/menu-row'
import type { AccountSession } from '../types'
import { LanguageMenu } from './LanguageMenu'
import { ThemeMenu } from './ThemeMenu'

interface AccountMenuProps {
  account?: AccountSession
}

// Settings and the theme are not tabs: they live here, with who is signed in and the way out.
export function AccountMenu({ account }: AccountMenuProps) {
  const navigate = useNavigate()
  const replay = useFirstWeekStore((state) => state.replay)
  return (
    // Radix menus default to ltr; the app is Arabic-only (D-06).
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={t('shell.account.label')}
          className="size-11 shrink-0 rounded-full bg-card p-0.5 hover:bg-muted! hover:text-foreground"
        >
          {/* The picture or first letter stands for the account; the icon only while it loads. */}
          {account ? (
            <UserAvatar
              name={account.name}
              src={account.avatarUrl}
              className="size-full"
            />
          ) : (
            <User className="size-5" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-2"
      >
        {account ? (
          <DropdownMenuLabel className="flex items-center gap-3 px-3 pt-3 pb-4 font-normal">
            <UserAvatar
              name={account.name}
              src={account.avatarUrl}
              className="size-11 border"
            />
            <span className="flex min-w-0 flex-col items-start gap-0.5">
              <span
                title={account.name}
                className="max-w-full truncate text-base font-medium"
              >
                {account.name}
              </span>
              {/* The address reads left to right inside the Arabic menu; a long one wraps, never cut. */}
              <span className="text-xs wrap-anywhere text-muted-foreground">
                <bdi dir="ltr">{account.email}</bdi>
              </span>
            </span>
          </DropdownMenuLabel>
        ) : null}
        <DropdownMenuItem asChild className={MENU_ROW}>
          <Link to="/settings">
            <Settings2 className="size-5" aria-hidden="true" />
            {t('shell.account.settings')}
          </Link>
        </DropdownMenuItem>
        <ThemeMenu />
        <LanguageMenu />
        {account ? (
          <DropdownMenuItem
            onSelect={() => {
              replay(account.id)
              void navigate({ to: '/today' })
            }}
            className={cn(MENU_ROW, 'py-2')}
          >
            <Compass className="size-5" aria-hidden="true" />
            <span className="flex min-w-0 flex-col">
              {t('shell.account.guide')}
              <span className="text-xs text-muted-foreground">
                {t('shell.account.guideText')}
              </span>
            </span>
          </DropdownMenuItem>
        ) : null}
        {account ? (
          <DropdownMenuItem
            disabled={account.signingOut}
            onSelect={account.onSignOut}
            className={MENU_ROW}
          >
            <LogOut className="size-5 rtl:-scale-x-100" aria-hidden="true" />
            {t('shell.account.signOut')}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
