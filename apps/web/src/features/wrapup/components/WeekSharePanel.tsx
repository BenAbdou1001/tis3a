import type { ShareFormat } from '@tis3a/contracts'
import { useState } from 'react'
import { ShareCard } from '@/shared/components/common/ShareCard'
import { t } from '@/shared/i18n/t'
import { useWeekImage } from '../api/queries'

interface WeekSharePanelProps {
  weekStart: string
  leave?: string
  onLeave?: () => void
  onUsed?: () => void
}

/** The share image of a week. */
export function WeekSharePanel({ weekStart, ...rest }: WeekSharePanelProps) {
  const [format, setFormat] = useState<ShareFormat>('story')
  return (
    <ShareCard
      format={format}
      onFormat={setFormat}
      image={useWeekImage(weekStart, format)}
      alt={t('wrapup.share.preview')}
      title={t('wrapup.share.title')}
      invite={t('wrapup.share.invite')}
      {...rest}
    />
  )
}
