import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { SWATCH_PAGE } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { WeekArea, WeekView } from '../types'

/** The tab of the whole week; the others are area ids. */
export const ALL = 'all'
/** From here the names fill the row: "new area" keeps only its sign. */
const MANY = 4

interface WeekTabsProps {
  view: WeekView
  areas: WeekArea[]
  active: string
  /** Absent outside this week. */
  onNewArea?: () => void
  /** While the week is being rebalanced. */
  disabled: boolean
}

/** The whole week first, then its areas. The open tab and the page under it are one surface. */
export function WeekTabs({
  view,
  areas,
  active,
  onNewArea,
  disabled,
}: WeekTabsProps) {
  const hoursOf = (done: number, planned: number) =>
    planned > 0
      ? t('week.tabs.hoursOf', {
          done: duration(done),
          planned: duration(planned),
        })
      : duration(done)
  return (
    <div
      className={cn(
        'flex items-center overflow-x-auto [scrollbar-width:none]',
        disabled && 'opacity-40 max-lg:hidden',
      )}
    >
      <TabsList
        aria-label={t('week.tabs.label')}
        className="shrink-0 items-stretch justify-start rounded-none bg-transparent p-0 group-data-[orientation=horizontal]/tabs:h-auto"
      >
        <Tab
          value={ALL}
          surface={active === ALL ? 'bg-card' : undefined}
          name={t('week.tabs.all')}
          hours={hoursOf(view.loggedMinutes, view.targetMinutes)}
          disabled={disabled}
        />
        {areas.map((area) => (
          <Tab
            key={area.id}
            value={area.id}
            surface={active === area.id ? SWATCH_PAGE[area.swatch] : undefined}
            dot={<Dot swatch={area.swatch} />}
            name={area.name}
            hours={hoursOf(area.loggedMinutes, area.plannedMinutes)}
            disabled={disabled}
          />
        ))}
      </TabsList>
      {onNewArea ? (
        areas.length >= MANY ? (
          <Button
            variant="ghost"
            size="icon"
            className="ms-2 size-11 shrink-0 rounded-full bg-card lg:ms-auto"
            aria-label={t('week.tabs.newArea')}
            disabled={disabled}
            onClick={onNewArea}
          >
            <Plus aria-hidden="true" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            className="ms-2 min-h-11 shrink-0 rounded-full text-primary"
            disabled={disabled}
            onClick={onNewArea}
          >
            <Plus aria-hidden="true" />
            {t('week.tabs.newArea')}
          </Button>
        )
      ) : null}
    </div>
  )
}

interface TabProps {
  value: string
  /** The colour it shares with its page, while open. */
  surface?: string
  dot?: ReactNode
  name: string
  hours: string
  disabled: boolean
}

function Tab({ value, surface, dot, name, hours, disabled }: TabProps) {
  return (
    // The surface is on the inner box: the trigger's own open and dark styles would win over it.
    <TabsTrigger
      value={value}
      data-tab={value}
      disabled={disabled}
      className="h-auto flex-none rounded-t-[20px] rounded-b-none border-0 p-0 bg-transparent! text-foreground! group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none after:hidden focus-visible:ring-inset disabled:opacity-100"
    >
      <span
        className={cn(
          'flex min-h-12 flex-col items-start justify-center gap-0.5 rounded-t-[20px] px-4 py-3 transition-colors lg:min-h-20 lg:px-6',
          surface,
        )}
      >
        <span className="flex items-center gap-2 text-sm lg:text-base">
          {dot}
          <span className="max-w-40 truncate">{name}</span>
        </span>
        <span className="hidden text-sm font-normal text-muted-foreground lg:block">
          {hours}
        </span>
      </span>
    </TabsTrigger>
  )
}
