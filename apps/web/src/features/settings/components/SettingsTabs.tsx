import { Link } from '@tanstack/react-router'
import { SunMedium, Target, UserRound } from 'lucide-react'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import { SETTINGS_SECTIONS } from '../lib/sections'
import type { SettingsSection } from '../lib/sections'

const ICONS = { day: SunMedium, areas: Target, account: UserRound }

/** The page's three tabs. They are links, so each has its address. */
export function SettingsTabs({ current }: { current: SettingsSection }) {
  return (
    <nav aria-label={t('settings.sections')} className="w-full sm:w-auto">
      <ul className="glide m-0 grid list-none grid-cols-3 gap-1 rounded-3xl border bg-card p-1 before:rounded-2xl before:bg-accent sm:flex sm:rounded-full sm:before:rounded-full">
        {SETTINGS_SECTIONS.map((section) => {
          const Icon = ICONS[section]
          const open = section === current
          return (
            <li key={section} className="flex">
              <Link
                to="/settings"
                search={{ section }}
                aria-current={open ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-center text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:flex-row sm:gap-2.5 sm:rounded-full sm:px-5 sm:text-sm',
                  open
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon aria-hidden="true" className="size-4.5 shrink-0" />
                {t(`settings.tabs.${section}`)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
