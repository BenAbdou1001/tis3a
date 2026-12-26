import type { Swatch } from '@tis3a/contracts'
import { FOCUS_POINTS } from '@tis3a/contracts'
import { useForm, useStore } from '@tanstack/react-form'
import { Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { PointsRing } from '@/shared/components/common/PointsRing'
import { Stepper } from '@/shared/components/common/Stepper'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { toast } from '@/shared/stores/toast-store'
import { useRebalance } from '../api/mutations'
import { plannedMinutes, totalPoints } from '../lib/allocation'
import { givenRing } from '../lib/ring'
import { RebalanceGuide } from './RebalanceGuide'

interface RebalanceArea {
  id: string
  name: string
  swatch: Swatch
  /** Its points now; 0 outside the plan. */
  points: number
  loggedMinutes: number
  inPlan: boolean
}

interface RebalancePanelProps {
  weekStart: string
  /** `YYYY-MM-DD` of the week's last day. */
  lastDay: string
  targetMinutes: number
  /** The plan's areas in plan order, then every other active area: a point can go to any of them. */
  areas: readonly RebalanceArea[]
  onNewArea: () => void
  onClose: () => void
  /** The first time, it is practised: where the guide's bar stands, and the way out. */
  guide?: { slot: HTMLElement | null; onLater: () => void }
}

/** "إعادة توازن الأسبوع", in the place of the week's page: new points from today to its end; applied only at 9. */
export function RebalancePanel({
  weekStart,
  lastDay,
  targetMinutes,
  areas,
  onNewArea,
  onClose,
  guide,
}: RebalancePanelProps) {
  const rebalance = useRebalance(weekStart)
  // Read once: a form whose defaults change resets itself, and a refetch must not undo the user's steps.
  const [initial] = useState((): Record<string, number> =>
    Object.fromEntries(
      areas
        .filter(({ inPlan }) => inPlan)
        .map(({ id, points }) => [id, points]),
    ),
  )
  const form = useForm({
    defaultValues: { points: initial },
    onSubmit: async ({ value }) => {
      try {
        await rebalance.mutateAsync(
          // An area that got a point and gave it back was never part of the plan.
          Object.fromEntries(
            Object.entries(value.points).filter(
              ([id, count]) => count > 0 || id in initial,
            ),
          ),
        )
      } catch {
        // Shown from `rebalance.error` above the areas.
        return
      }
      toast(t('plans.rebalance.applied'))
      onClose()
    },
  })
  const points = useStore(form.store, (state) => state.values.points)
  const free = FOCUS_POINTS - totalPoints(points)
  const movedBy = (area: RebalanceArea) =>
    (points[area.id] ?? 0) - (initial[area.id] ?? 0)
  const changed = areas.some((area) => movedBy(area) !== 0)
  const guard = useDirtyGuard(changed, onClose)
  const title = useRef<HTMLHeadingElement>(null)
  // It takes the place of the page: start reading at its title.
  useEffect(() => title.current?.focus(), [])

  const inPlan = areas.filter((area) => area.id in initial)
  const outside = areas.filter((area) => !(area.id in initial))
  const step = (area: RebalanceArea, className?: string) => (
    <Stepper
      label={t('plans.rebalance.area', { area: area.name })}
      value={points[area.id] ?? 0}
      max={(points[area.id] ?? 0) + free}
      className={cn('[&_button]:rounded-full [&_output]:min-w-7', className)}
      onChange={(next) =>
        form.setFieldValue('points', (current) => ({
          ...current,
          [area.id]: next,
        }))
      }
    />
  )
  const about = (count: number) =>
    t('plans.rebalance.about', {
      length: duration(plannedMinutes(count, targetMinutes)),
    })

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[360px_minmax(0,1fr)] xl:gap-18">
      <PointsRing
        points={givenRing(
          areas.map(({ id, swatch, points: was }) => ({
            swatch,
            points: points[id] ?? 0,
            was,
          })),
        )}
        label={t('plans.rebalance.ring', { given: FOCUS_POINTS - free })}
        className="w-61 justify-self-center lg:mt-14 lg:w-75 xl:w-90"
      >
        <span
          className={cn(
            'text-5xl font-medium lg:text-6xl',
            free > 0 && 'text-primary',
          )}
        >
          {free > 0 ? free : FOCUS_POINTS}
        </span>
        <span className="text-sm text-muted-foreground lg:text-base">
          {free > 0
            ? t('plans.rebalance.left', { count: free })
            : t('plans.rebalance.given')}
        </span>
      </PointsRing>
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2
            ref={title}
            tabIndex={-1}
            className="scroll-mt-24 text-2xl font-medium outline-none lg:text-[30px] lg:leading-10"
          >
            {t('plans.rebalance.title')}
          </h2>
          <p className="text-muted-foreground">
            {t('plans.rebalance.text', { day: weekdayName(lastDay) })}
          </p>
        </div>
        {rebalance.error ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage(rebalance.error)}</AlertDescription>
          </Alert>
        ) : null}
        <ul className="m-0 flex list-none flex-col divide-y p-0">
          {inPlan.map((area) => (
            <li
              key={area.id}
              data-points={area.id}
              className="flex min-h-20 flex-wrap items-center gap-x-4 gap-y-1 py-3"
            >
              <Dot swatch={area.swatch} className="size-3" />
              <span className="flex min-w-24 flex-1 flex-col">
                <span className="break-words font-medium">{area.name}</span>
                <span className="text-sm text-muted-foreground">
                  {area.loggedMinutes > 0
                    ? t('plans.rebalance.logged', {
                        length: duration(area.loggedMinutes),
                      })
                    : t('plans.rebalance.notStarted')}
                </span>
              </span>
              <span className="flex min-w-28 flex-col max-sm:order-1 max-sm:ms-7 max-sm:w-full max-sm:flex-row max-sm:gap-3 max-sm:text-sm">
                <span className="font-medium">
                  {about(points[area.id] ?? 0)}
                </span>
                {movedBy(area) === 0 ? null : (
                  <span className="text-sm text-muted-foreground">
                    {t('plans.rebalance.was', {
                      length: duration(
                        plannedMinutes(initial[area.id] ?? 0, targetMinutes),
                      ),
                    })}
                  </span>
                )}
              </span>
              {step(area)}
            </li>
          ))}
        </ul>
        <section className="flex flex-col gap-3 rounded-[20px] bg-background p-5">
          <h3 className="font-medium">{t('plans.rebalance.outside')}</h3>
          {outside.length > 0 ? (
            <ul className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-2 p-0 sm:grid-cols-2">
              {outside.map((area) => {
                const count = points[area.id] ?? 0
                return (
                  <li
                    key={area.id}
                    data-points={area.id}
                    className="flex min-h-14 items-center gap-3"
                  >
                    <Dot swatch={area.swatch} className="size-3" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="break-words">{area.name}</span>
                      {count > 0 ? (
                        <span className="text-sm text-muted-foreground">
                          {about(count)}
                        </span>
                      ) : null}
                    </span>
                    {step(
                      area,
                      // Only "+" until it has a point; the place of the rest is kept, so "+" never moves.
                      count === 0
                        ? '[&_output]:invisible [&>button:first-child]:invisible'
                        : undefined,
                    )}
                  </li>
                )
              })}
            </ul>
          ) : null}
          <Button
            variant="ghost"
            data-guide="rebalance-area"
            className="-ms-3 min-h-11 self-start text-primary"
            onClick={onNewArea}
          >
            <Plus aria-hidden="true" />
            {t('plans.rebalance.newArea')}
          </Button>
        </section>
        {/* On phones the actions stay in reach under a long list, unless the guide's bar is there. */}
        <div
          className={cn(
            'flex flex-wrap items-center gap-3 max-lg:-mx-5 max-lg:border-t max-lg:bg-card max-lg:px-5 max-lg:py-4',
            !guide && 'max-lg:sticky max-lg:bottom-0',
          )}
        >
          <p
            aria-live="polite"
            className="min-w-52 flex-1 text-sm text-muted-foreground max-sm:basis-full"
          >
            {hint(areas, movedBy, free)}
          </p>
          <Button
            variant="outline"
            className="min-h-12 rounded-full px-6 max-sm:flex-1"
            onClick={guard.requestClose}
          >
            {t('common.cancel')}
          </Button>
          <Button
            className="min-h-12 rounded-full px-6 max-sm:flex-1"
            disabled={free !== 0 || !changed || rebalance.isPending}
            onClick={() => void form.handleSubmit()}
          >
            {t('plans.rebalance.apply')}
          </Button>
        </div>
      </div>
      <ConfirmDialog {...guard.confirmProps} />
      {guide?.slot
        ? createPortal(
            <RebalanceGuide
              areas={areas.map(({ id, name }) => ({
                id,
                name,
                was: initial[id] ?? 0,
                now: points[id] ?? 0,
              }))}
              targetMinutes={targetMinutes}
              isPending={rebalance.isPending}
              onLater={guide.onLater}
              onUndo={onClose}
              onApply={() => void form.handleSubmit()}
            />,
            guide.slot,
          )
        : null}
    </div>
  )
}

/** What to do next, or what would change. */
function hint(
  areas: readonly RebalanceArea[],
  movedBy: (area: RebalanceArea) => number,
  free: number,
): string {
  if (free > 0) {
    return t('plans.rebalance.give', { count: free })
  }
  const moved = areas.filter((area) => movedBy(area) !== 0)
  if (moved.length === 0) {
    return t('plans.rebalance.take')
  }
  const from = moved.find((area) => movedBy(area) === -1)
  const to = moved.find((area) => movedBy(area) === 1)
  return from && to && moved.length === 2
    ? t('plans.rebalance.moved', { from: from.name, to: to.name })
    : t('plans.rebalance.ready')
}
