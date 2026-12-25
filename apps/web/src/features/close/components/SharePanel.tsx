import type { ShareFormat } from '@tis3a/contracts'
import { useState } from 'react'
import { ShareCard } from '@/shared/components/common/ShareCard'
import { t } from '@/shared/i18n/t'
import { useShareImage } from '../api/queries'
import type { Close } from '../types'

interface SharePanelProps {
  close: Close
  leave?: string
  onLeave?: () => void
  onUsed?: () => void
}

/** The share image of a closed day (FR-04, FR-05). */
export function SharePanel({ close, ...rest }: SharePanelProps) {
  const [format, setFormat] = useState<ShareFormat>('story')
  return (
    <ShareCard
      format={format}
      onFormat={setFormat}
      image={useShareImage(close, format)}
      alt={t('close.share.preview')}
      title={t('close.share.title')}
      invite={t('close.share.invite')}
      {...rest}
    />
  )
}
