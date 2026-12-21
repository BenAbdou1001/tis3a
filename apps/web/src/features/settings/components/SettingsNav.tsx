import { t } from '@/shared/i18n/t'

/** The page's sections in order, as anchors: `id` matches each `SettingsRow`. */
const sections = () =>
  [
    { id: 'account', title: t('settings.account.title') },
    { id: 'location', title: t('settings.location.title') },
    { id: 'day', title: t('settings.day.title') },
    { id: 'reminders', title: t('settings.reminders.title') },
    { id: 'week', title: t('settings.week.title') },
    { id: 'data', title: t('settings.data.title') },
  ] as const

/**
 * Jump links to the sections: a row of chips that stays at the top of the screen on phones, a list that stays beside
 * the sections from `lg`.
 */
export function SettingsNav() {
  return (
    <nav
      aria-label={t('settings.sections')}
      className="sticky top-0 z-10 -mx-4 bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:top-6 lg:mx-0 lg:self-start lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
    >
      <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 lg:flex-col lg:gap-1 lg:overflow-visible">
        {sections().map((section) => (
          <li key={section.id} className="shrink-0">
            <a
              href={`#${section.id}`}
              className="flex min-h-11 items-center rounded-full border bg-card px-4 text-sm whitespace-nowrap text-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:rounded-lg lg:border-0 lg:bg-transparent lg:px-3 lg:text-muted-foreground lg:hover:text-foreground"
            >
              {section.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
