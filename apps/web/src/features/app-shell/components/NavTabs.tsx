import { Link } from '@tanstack/react-router'
import { Calendar, ChartColumn, Sun } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { t } from '@/shared/i18n/t'

// A function, not a constant: labels follow the language of each render (the server renders both).
const tabs = () =>
  [
    { to: '/today', label: t('shell.nav.today'), icon: Sun },
    { to: '/week', label: t('shell.nav.week'), icon: Calendar },
    { to: '/insights', label: t('shell.nav.insights'), icon: ChartColumn },
  ] as const

// Three places, active one a card pill. On phones inactive tabs shrink to their icon (all of them under 380 px);
// the label stays in the DOM as the accessible name.
export function NavTabs() {
  return (
    <nav
      aria-label={t('shell.nav.label')}
      className="glide flex items-center gap-1 before:rounded-full before:bg-card before:shadow-sm"
    >
      {tabs().map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          title={label}
          data-tour={to.slice(1)}
          className="flex h-11 items-center justify-center gap-2.5 rounded-full px-3 text-muted-foreground transition-colors not-data-[status=active]:hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-5 data-[status=active]:bg-card data-[status=active]:text-foreground data-[status=active]:shadow-sm"
        >
          {({ isActive }) => (
            <>
              <Icon className="size-[18px]" aria-hidden="true" />
              <span
                className={cn(
                  'paragraph-sm font-medium',
                  isActive ? 'max-[380px]:sr-only' : 'sr-only sm:not-sr-only',
                )}
              >
                {label}
              </span>
            </>
          )}
        </Link>
      ))}
    </nav>
  )
}
