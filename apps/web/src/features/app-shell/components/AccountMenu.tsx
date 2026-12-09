import { Link } from '@tanstack/react-router'
import { Check, Moon, Settings, Sun, SunMoon, User } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { setThemeMode } from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'
import { t } from '@/shared/i18n/t'

const THEMES = [
  { mode: 'light', label: t('shell.theme.light'), icon: Sun },
  { mode: 'dark', label: t('shell.theme.dark'), icon: Moon },
  { mode: 'auto', label: t('shell.theme.auto'), icon: SunMoon },
] as const satisfies readonly {
  mode: ThemeMode
  label: string
  icon: typeof Sun
}[]

// Settings and the theme are not tabs: they live here. TODO(W1.3): the profile (name, email) and sign out join this menu.
export function AccountMenu() {
  const theme = useThemeMode()
  return (
    // Radix menus default to ltr; the app is Arabic-only (D-06).
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={t('shell.account.label')}
          className="size-11 shrink-0 rounded-full bg-card hover:bg-muted hover:text-foreground dark:hover:bg-muted"
        >
          <User className="size-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuItem asChild className="min-h-11 gap-2.5">
          <Link to="/settings">
            <Settings className="size-[18px]" aria-hidden="true" />
            {t('shell.account.settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('shell.theme.label')}</DropdownMenuLabel>
        {THEMES.map(({ mode, label, icon: Icon }) => (
          <DropdownMenuItem
            key={mode}
            aria-current={theme === mode || undefined}
            onSelect={() => setThemeMode(mode)}
            className="min-h-11 gap-2.5"
          >
            <Icon className="size-[18px]" aria-hidden="true" />
            {label}
            {theme === mode && (
              <Check className="ms-auto size-4" aria-hidden="true" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
