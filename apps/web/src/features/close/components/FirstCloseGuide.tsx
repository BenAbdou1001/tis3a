import { createPortal } from 'react-dom'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { GuideStop } from '@/shared/components/common/GuideStop'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'

interface FirstCloseGuideProps {
  /** The end of the page, where the bar stands. */
  slot: HTMLElement
  /** The button that opens the sky; once closed, what comes next; then the dot goes home. */
  moment: 'start' | 'end' | 'home'
  yesterday: boolean
  /** The day to close is the user's first one, not a later one. */
  isFirst: boolean
  /** Without sessions. */
  isEmpty: boolean
  /** Tomorrow is planned. */
  hasNext: boolean
  onLater: () => void
  onEnd: () => void
  onHome: () => void
}

/** The guide of the first close, on Today: before and after the sky (`CloseSky` leads the part between). */
export function FirstCloseGuide({
  slot,
  moment,
  yesterday,
  isFirst,
  isEmpty,
  hasNext,
  onLater,
  onEnd,
  onHome,
}: FirstCloseGuideProps) {
  const day = yesterday ? 'yesterday' : 'today'
  const starts = moment === 'start'
  return createPortal(
    <GuideStop
      target={
        starts
          ? '[data-guide="close"]'
          : yesterday
            ? '[data-current]'
            : '[data-guide="tomorrow"]'
      }
      title={
        starts
          ? t(`close.guide.${day}.${isFirst ? 'first' : 'title'}`)
          : hasNext || yesterday
            ? t(`close.guide.end.${day}`)
            : t('close.guide.today.title')
      }
      text={
        starts
          ? t(
              isEmpty && !yesterday
                ? 'close.guide.today.empty'
                : `close.guide.${day}.text`,
            )
          : t('close.guide.end.text')
      }
      home={moment === 'home'}
      onHome={onHome}
    >
      {starts ? (
        <GuideLater onClick={onLater} />
      ) : (
        <Button onClick={onEnd}>{t('guide.ok')}</Button>
      )}
    </GuideStop>,
    slot,
  )
}
