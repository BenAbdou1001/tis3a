import { Link } from '@tanstack/react-router'
import { Check, LogOut, Moon, Settings, Sun, SunMoon, User } from 'lucide-react'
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
import { LANGUAGE_NAMES } from '@/shared/i18n/ar'
import { LOCALES, getLocale, setLocale } from '@/shared/lib/locale'
import { t } from '@/shared/i18n/t'
import type { AccountSession } from '../types'

// A function, not a constant: labels follow the language of each render (the server renders both).
const themes = () =>
  [
    { mode: 'light', label: t('shell.theme.light'), icon: Sun },
    { mode: 'dark', label: t('shell.theme.dark'), icon: Moon },
    { mode: 'auto', label: t('shell.theme.auto'), icon: SunMoon },
  ] as const satisfies readonly {
    mode: ThemeMode
    label: string
    icon: typeof Sun
  }[]

interface AccountMenuProps {
  account?: AccountSession
}

// Settings and the theme are not tabs: they live here, with who is signed in and the way out.
export function AccountMenu({ account }: AccountMenuProps) {
  const theme = useThemeMode()
  return (
    // Radix menus default to ltr; the app is Arabic-only (D-06).
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={t('shell.account.label')}
          className="size-11 shrink-0 rounded-full bg-card hover:bg-muted! hover:text-foreground"
        >
          <User className="size-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {account ? (
          <>
            <DropdownMenuLabel className="flex flex-col items-start gap-0.5 font-normal">
              <span
                title={account.name}
                className="max-w-full truncate text-sm font-medium text-foreground"
              >
                {account.name}
              </span>
              {/* The address reads left to right inside the Arabic menu. */}
              <bdi
                dir="ltr"
                title={account.email}
                className="max-w-full truncate text-xs text-muted-foreground"
              >
                {account.email}
              </bdi>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem asChild className="min-h-11 gap-2.5">
          <Link to="/settings">
            <Settings className="size-[18px]" aria-hidden="true" />
            {t('shell.account.settings')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('shell.theme.label')}</DropdownMenuLabel>
        {themes().map(({ mode, label, icon: Icon }) => (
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
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t('shell.language.label')}</DropdownMenuLabel>
        {LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            lang={locale}
            aria-current={locale === getLocale() || undefined}
            onSelect={() => {
              if (locale !== getLocale()) {
                setLocale(locale)
              }
            }}
            className="min-h-11 gap-2.5"
          >
            {LANGUAGE_NAMES[locale]}
            {locale === getLocale() && (
              <Check className="ms-auto size-4" aria-hidden="true" />
            )}
          </DropdownMenuItem>
        ))}
        {account ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={account.signingOut}
              onSelect={account.onSignOut}
              className="min-h-11 gap-2.5"
            >
              <LogOut className="size-[18px]" aria-hidden="true" />
              {t('shell.account.signOut')}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
