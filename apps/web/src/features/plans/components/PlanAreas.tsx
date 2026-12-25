import { useEffect, useRef } from 'react'
import { FOCUS_POINTS } from '@tis3a/contracts'
import { Plus, Trash2 } from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
import { PointsRing } from '@/shared/components/common/PointsRing'
import { Stepper } from '@/shared/components/common/Stepper'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { useProgress } from '@/shared/hooks/use-progress'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { plannedMinutes } from '../lib/allocation'
import { givenRing } from '../lib/ring'
import { AREA_NAME_MAX_LENGTH } from '../lib/schema'
import type { PlanRow } from '../types'

const SUGGESTIONS = [
  'work',
  'study',
  'family',
  'sport',
  'quran',
  'project',
] as const

interface PlanAreasProps {
  rows: readonly PlanRow[]
  points: Readonly<Record<string, number>>
  total: number
  weeklyTargetMinutes: number
  /** The points of the week before; a changed area says what it had. */
  previous: Readonly<Record<string, number>> | null
  /** The review: minutes each area got in the week before, and its ring filling again. */
  worked?: Readonly<Record<string, number>>
  /** The user has no area yet: common ones are offered. */
  suggest: boolean
  /** The step of the guide, which says the hints itself: the points come at the second one. */
  guideStep?: number
  onPointsChange: (key: string, points: number) => void
  onDraftRename: (key: string, name: string) => void
  onDraftRemove: (key: string) => void
  onDraftAdd: (name: string) => void
}

/** The nine points as a big ring, beside one band per area with its hours and its points. */
export function PlanAreas({
  rows,
  points,
  total,
  weeklyTargetMinutes,
  previous,
  worked,
  suggest,
  guideStep,
  onPointsChange,
  onDraftRename,
  onDraftRemove,
  onDraftAdd,
}: PlanAreasProps) {
  const lastDraft = useRef<HTMLInputElement>(null)
  // Removing a draft or taking a suggestion unmounts its button: focus moves to "new area".
  const addButton = useRef<HTMLButtonElement>(null)
  const blanks = rows.filter((row) => row.draft && !row.name).length
  const known = useRef(blanks)
  // Focus the name of a blank area just added (not one already there on mount, nor a suggestion).
  useEffect(() => {
    if (blanks > known.current) {
      lastDraft.current?.focus()
    }
    known.current = blanks
  }, [blanks])
  const dealt = useProgress(worked !== undefined, 1.1)
  const minutesOf = (key: string) =>
    plannedMinutes(points[key] ?? 0, weeklyTargetMinutes)
  const offered = suggest
    ? SUGGESTIONS.map((key) => t(`plans.points.suggestions.${key}`)).filter(
        (name) => !rows.some((row) => row.name.trim() === name),
      )
    : []

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[344px_minmax(0,1fr)] xl:gap-16">
      <PointsRing
        points={givenRing(
          rows.map(({ key, swatch }) => ({ swatch, points: points[key] ?? 0 })),
        ).map((point) =>
          worked ? { ...point, fill: point.fill * dealt } : point,
        )}
        label={t('plans.rebalance.ring', { given: total })}
        className={cn(
          'w-61 justify-self-center lg:w-75 xl:w-86',
          // On phones the guide keeps what it speaks of above its bar.
          guideStep && 'max-sm:w-44',
          guideStep === 1 && 'max-lg:hidden',
        )}
      >
        <span className="text-3xl font-medium tabular-nums xl:text-[40px] xl:leading-12">
          {duration(rows.reduce((sum, { key }) => sum + minutesOf(key), 0))}
        </span>
        <span aria-hidden="true" className="text-muted-foreground">
          {t('plans.points.total', { total })}
        </span>
      </PointsRing>
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="mb-2 flex flex-col gap-1">
          <h2 className="text-xl font-medium">{t('plans.points.title')}</h2>
          {guideStep ? null : (
            <p className="text-muted-foreground">
              {t(
                rows.length === 0 ? 'plans.points.empty' : 'plans.points.hint',
              )}
            </p>
          )}
        </div>
        {rows.length > 0 ? (
          <ul
            data-guide="points"
            className="m-0 flex list-none flex-col gap-2.5 p-0"
          >
            {rows.map((row, index) => {
              const value = points[row.key] ?? 0
              const before = row.draft ? undefined : previous?.[row.key]
              return (
                <li
                  key={row.key}
                  className={cn(
                    'flex min-h-17 animate-in fade-in-0 slide-in-from-bottom-2 items-center gap-3.5 rounded-[18px] py-2 ps-4 pe-2 transition-colors sm:ps-5',
                    value > 0 ? SWATCH_SOFT[row.swatch] : 'bg-background',
                    // Phones: the name to type takes its own line.
                    row.draft && 'max-sm:flex-wrap max-sm:justify-end',
                  )}
                >
                  <Dot swatch={row.swatch} className="size-3" />
                  <div
                    className={cn(
                      'flex min-w-0 flex-1 flex-col gap-x-4 sm:flex-row sm:items-center',
                      row.draft && 'max-sm:basis-[calc(100%-2rem)]',
                    )}
                  >
                    {row.draft ? (
                      <div className="flex min-w-0 flex-1 items-center gap-1">
                        <Input
                          ref={
                            index === rows.length - 1 ? lastDraft : undefined
                          }
                          aria-label={t('plans.points.draftName')}
                          placeholder={t('plans.points.draftPlaceholder')}
                          autoComplete="off"
                          maxLength={AREA_NAME_MAX_LENGTH}
                          className="h-11 min-w-0 bg-card"
                          value={row.name}
                          onChange={(event) =>
                            onDraftRename(row.key, event.target.value)
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11"
                          aria-label={t('plans.points.removeDraft')}
                          onClick={() => {
                            onDraftRemove(row.key)
                            addButton.current?.focus()
                          }}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                    ) : (
                      <span className="flex min-w-0 flex-1 flex-col font-medium break-words sm:text-lg">
                        {row.name}
                        {worked ? (
                          <span className="text-sm font-normal text-muted-foreground">
                            {worked[row.key]
                              ? t('plans.points.worked', {
                                  length: duration(worked[row.key] ?? 0),
                                })
                              : t('plans.points.notWorked')}
                          </span>
                        ) : null}
                      </span>
                    )}
                    <span className="text-sm text-muted-foreground sm:min-w-30 sm:text-end sm:text-base">
                      {value > 0
                        ? duration(minutesOf(row.key))
                        : total === FOCUS_POINTS
                          ? t('plans.points.none')
                          : null}
                      {!worked && before !== undefined && before !== value
                        ? ` ${t('plans.points.was', { points: before })}`
                        : null}
                    </span>
                  </div>
                  {guideStep === 1 ? null : (
                    <Stepper
                      label={t('plans.points.area', {
                        area: row.name.trim() || t('plans.points.newArea'),
                      })}
                      value={value}
                      max={value + FOCUS_POINTS - total}
                      className="shrink-0 rounded-full bg-card p-0.5 [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-transparent [&_button]:shadow-none [&_output]:min-w-6 max-sm:gap-0"
                      onChange={(next) => onPointsChange(row.key, next)}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        ) : null}
        <div data-guide="areas" className="flex flex-wrap items-center gap-2">
          {offered.map((name) => (
            <Button
              key={name}
              type="button"
              variant="outline"
              className="min-h-11 rounded-full px-4"
              onClick={() => {
                onDraftAdd(name)
                addButton.current?.focus()
              }}
            >
              <Plus aria-hidden="true" />
              {name}
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            ref={addButton}
            className="min-h-11 text-primary"
            onClick={() => onDraftAdd('')}
          >
            <Plus aria-hidden="true" />
            {t('plans.points.newArea')}
          </Button>
        </div>
      </div>
    </div>
  )
}
