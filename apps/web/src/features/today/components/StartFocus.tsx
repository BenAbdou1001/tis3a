import type { TimerTargetMinutes } from '@tis3a/contracts'
import { Play } from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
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
import { useStartTimer } from '../api/mutations'
import type { TodayArea } from '../types'

/** The length Today's timer starts with too, until the user picks another one there. */
const TARGET: TimerTargetMinutes = 60

interface StartFocusProps {
  /** The areas offered. */
  areas: TodayArea[]
  /** The area in view; `null`: the user chooses one, it is never chosen for them. */
  areaId: string | null
  /** The area the timer runs on, else `null`. */
  runningAreaId: string | null
  /** Beside a more important button. */
  quiet?: boolean
  className?: string
}

/** Starts the timer from outside Today; a timer on another area is stopped and saved first. */
export function StartFocus({
  areas,
  areaId,
  runningAreaId,
  quiet,
  className,
}: StartFocusProps) {
  const start = useStartTimer()
  const area = areas.find((entry) => entry.id === areaId)
  const run = (id: string) =>
    start.mutate({
      areaId: id,
      targetMinutes: TARGET,
      switching: runningAreaId !== null,
    })
  const look = cn(
    'min-h-12 rounded-full px-7 text-base has-[>svg]:px-7',
    className,
  )
  const variant = quiet ? 'outline' : 'default'
  const icon = <Play aria-hidden="true" className="fill-current" />

  if (area ? area.id === runningAreaId : runningAreaId !== null) {
    return (
      <p
        className={cn(
          'flex min-h-12 items-center justify-center gap-2 text-sm font-medium text-primary',
          className,
        )}
      >
        <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
        {t('today.week.running')}
      </p>
    )
  }
  if (area) {
    return (
      <Button
        variant={variant}
        className={look}
        disabled={start.isPending}
        onClick={() => run(area.id)}
      >
        {icon}
        <span className="max-w-40 truncate">
          {t('today.week.startArea', { area: area.name })}
        </span>
      </Button>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={variant} className={look} disabled={start.isPending}>
          {icon}
          {t('today.week.start')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel>{t('today.week.pick')}</DropdownMenuLabel>
        {areas.map((entry) => (
          <DropdownMenuItem
            key={entry.id}
            className="min-h-11"
            onSelect={() => run(entry.id)}
          >
            <Dot swatch={entry.swatch} />
            {entry.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
