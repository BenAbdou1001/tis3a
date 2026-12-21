import type { Swatch } from '@tis3a/contracts'
import { FOCUS_POINTS } from '@tis3a/contracts'
import { useForm, useStore } from '@tanstack/react-form'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { Stepper } from '@/shared/components/common/Stepper'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/shared/components/ui/sheet'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import { DIRECTION, getLocale } from '@/shared/lib/locale'
import { toast } from '@/shared/stores/toast-store'
import { useRebalance } from '../api/mutations'
import { plannedMinutes, totalPoints } from '../lib/allocation'

interface RebalanceSheetProps {
  weekStart: string
  /** `YYYY-MM-DD` of the week's last day. */
  lastDay: string
  sessionsCount: number
  minutesLeft: number
  targetMinutes: number
  /** The plan's areas in plan order with their current points. */
  areas: readonly { id: string; name: string; swatch: Swatch; points: number }[]
  onClose: () => void
}

/** "إعادة توازن الأسبوع": new points from today to the week's end; Apply only at 9 and when something changed. */
export function RebalanceSheet({
  weekStart,
  lastDay,
  sessionsCount,
  minutesLeft,
  targetMinutes,
  areas,
  onClose,
}: RebalanceSheetProps) {
  const rebalance = useRebalance(weekStart)
  const initial: Record<string, number> = Object.fromEntries(
    areas.map((area) => [area.id, area.points]),
  )
  const form = useForm({
    defaultValues: { points: initial },
    onSubmit: async ({ value }) => {
      try {
        await rebalance.mutateAsync(value.points)
      } catch {
        // Shown from `rebalance.error` above the areas.
        return
      }
      toast(t('plans.rebalance.applied'))
      onClose()
    },
  })
  const points = useStore(form.store, (state) => state.values.points)
  const total = totalPoints(points)
  const changed = areas.some((area) => points[area.id] !== area.points)
  const guard = useDirtyGuard(changed, onClose)
  const canApply = total === FOCUS_POINTS && changed && !rebalance.isPending

  return (
    <>
      <Sheet open onOpenChange={guard.onOpenChange}>
        {/* The end side: left in Arabic (RTL), right in English (LTR). */}
        <SheetContent
          {...guard.contentProps}
          side={DIRECTION[getLocale()] === 'rtl' ? 'left' : 'right'}
          showCloseButton={false}
          className="w-full gap-0 overflow-y-auto bg-card sm:max-w-[440px]"
        >
          <SheetHeader className="text-start">
            <SheetTitle className="text-base font-medium">
              {t('plans.rebalance.title')}
            </SheetTitle>
            <SheetDescription>
              {t('plans.rebalance.summary', {
                sessions: t('plans.rebalance.sessions', {
                  count: sessionsCount,
                }),
                left: duration(minutesLeft),
                day: weekdayName(lastDay),
              })}
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-3 px-4">
            {rebalance.error ? (
              <Alert variant="destructive">
                <AlertDescription>
                  {errorMessage(rebalance.error)}
                </AlertDescription>
              </Alert>
            ) : null}
            <ul className="flex flex-col gap-2">
              {areas.map((area) => {
                const value = points[area.id] ?? 0
                return (
                  <li
                    key={area.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border p-3"
                  >
                    <Dot swatch={area.swatch} />
                    <div className="flex min-w-28 flex-1 flex-col">
                      <span className="text-sm font-medium">{area.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {t('plans.rebalance.was', { points: area.points })}
                        {' · '}
                        {t('plans.rebalance.hours', {
                          hours: plannedMinutes(value, targetMinutes) / 60,
                        })}
                      </span>
                    </div>
                    <Stepper
                      label={t('plans.rebalance.area', { area: area.name })}
                      value={value}
                      max={value + FOCUS_POINTS - total}
                      onChange={(next) =>
                        form.setFieldValue('points', (current) => ({
                          ...current,
                          [area.id]: next,
                        }))
                      }
                    />
                  </li>
                )
              })}
            </ul>
            <p className="text-sm font-medium" aria-live="polite">
              {t('plans.rebalance.total', { total })}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('plans.rebalance.confirm')}
            </p>
          </div>
          <SheetFooter className="flex-row justify-end gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              onClick={guard.requestClose}
            >
              {t('common.cancel')}
            </Button>
            <Button
              className="min-h-11"
              disabled={!canApply}
              onClick={() => void form.handleSubmit()}
            >
              {t('plans.rebalance.apply')}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
