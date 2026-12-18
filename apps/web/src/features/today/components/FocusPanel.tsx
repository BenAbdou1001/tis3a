import { Link } from '@tanstack/react-router'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import { whereIsNow } from '../lib/now'
import type { TodayView } from '../types'

/**
 * Where the day stands now: the prayer gap, "plan your week" without a plan, else the current block.
 * shortcut: the area, task and timer controls come with W2.6, which also adds "ابدأ شيئًا الآن" to the gap.
 */
export function FocusPanel({
  view,
  minute,
}: {
  view: TodayView
  minute: number
}) {
  const now = whereIsNow(view, minute)
  return (
    <section
      aria-label={t('today.focus.label')}
      data-state={
        now.kind === 'prayer' ? 'prayer' : view.plan ? now.kind : 'no-plan'
      }
      className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:p-6"
    >
      {now.kind === 'prayer' ? (
        <>
          <h2 className="text-2xl font-medium">
            {t('today.focus.prayer', {
              prayer: t(`prayers.${now.prayer.name}`),
            })}
          </h2>
          {now.nextBlock ? (
            <p className="text-sm text-muted-foreground">
              {t('today.focus.nextBlock', {
                block: t(`blocks.${now.nextBlock.name}`),
                time: hm(now.nextBlock.start),
              })}
            </p>
          ) : null}
        </>
      ) : !view.plan ? (
        <>
          <h2 className="text-xl font-medium">{t('today.focus.noPlan')}</h2>
          <p className="text-sm text-muted-foreground">
            {t('today.focus.noPlanDescription')}
          </p>
          <Button asChild className="min-h-11 self-start">
            <Link to="/week">{t('today.focus.plan')}</Link>
          </Button>
        </>
      ) : now.kind === 'block' ? (
        <p className="text-sm font-medium text-muted-foreground">
          {t('today.focus.block', {
            block: t(`blocks.${now.block.name}`),
            time: hm(now.block.end),
          })}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t('today.focus.night')}
        </p>
      )}
    </section>
  )
}
