import { WrapUpBanner } from '@/shared/components/common/WrapUpBanner'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import type { WeekView } from '../types'

interface WrapUpStripProps {
  view: WeekView
  /** Last week was never wrapped up: the wrap-up closes it first. */
  isOverdue: boolean
}

/** The way into the wrap-up: on the last day of the week, or while last week is still open. */
export function WrapUpStrip({ view, isOverdue }: WrapUpStripProps) {
  const reached = view.areas
    .filter(
      ({ points, loggedMinutes, plannedMinutes }) =>
        points > 0 && loggedMinutes >= plannedMinutes,
    )
    .map(({ name }) => name)
  return (
    <WrapUpBanner
      title={t(isOverdue ? 'today.wrapUp.late.title' : 'week.wrapUp.title')}
      text={
        isOverdue ? (
          t('today.wrapUp.late.text')
        ) : (
          <>
            {t('week.wrapUp.text', {
              done: duration(view.loggedMinutes),
              total: duration(view.targetMinutes),
            })}
            {reached.length > 0
              ? ` ${t('week.wrapUp.reached', {
                  areas: reached.join(t('common.listSeparator')),
                })}`
              : null}
          </>
        )
      }
    />
  )
}
