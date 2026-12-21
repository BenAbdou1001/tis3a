import { Link } from '@tanstack/react-router'
import { User } from 'lucide-react'
import { UserAvatar } from '@/shared/components/common/UserAvatar'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { setThemeMode } from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'
import { LANGUAGE_NAMES } from '@/shared/i18n/ar'
import { LOCALES, getLocale, setLocale } from '@/shared/lib/locale'
import type { Locale } from '@/shared/lib/locale'
import { t } from '@/shared/i18n/t'
import type { AccountSession } from '../types'

// A function, not a constant: labels follow the language of each render (the server renders both).
const themes = () =>
  [
    { mode: 'light', label: t('shell.theme.light') },
    { mode: 'dark', label: t('shell.theme.dark') },
    { mode: 'auto', label: t('shell.theme.auto') },
  ] as const satisfies readonly { mode: ThemeMode; label: string }[]

// The menu's rows share one height; the radio dot sits at the end (the primitive pads the left, the end in RTL).
const ROW = 'min-h-11'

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
      <DropdownMenuContent align="end" className="w-64">
        {account ? (
          <>
            <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2.5 font-normal">
              <UserAvatar name={account.name} src={account.avatarUrl} />
              <span className="flex min-w-0 flex-col items-start gap-0.5">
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
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem asChild className={ROW}>
          <Link to="/settings">{t('shell.account.settings')}</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          {t('shell.theme.label')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(mode) => setThemeMode(mode as ThemeMode)}
        >
          {themes().map(({ mode, label }) => (
            <DropdownMenuRadioItem key={mode} value={mode} className={ROW}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuLabel className="pt-3 text-xs font-normal text-muted-foreground">
          {t('shell.language.label')}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={getLocale()}
          onValueChange={(locale) => {
            if (locale !== getLocale()) {
              setLocale(locale as Locale)
            }
          }}
        >
          {LOCALES.map((locale) => (
            <DropdownMenuRadioItem
              key={locale}
              value={locale}
              lang={locale}
              className={ROW}
            >
              {LANGUAGE_NAMES[locale]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {account ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={account.signingOut}
              onSelect={account.onSignOut}
              className={ROW}
            >
              {t('shell.account.signOut')}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
