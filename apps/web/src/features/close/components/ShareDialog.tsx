import { Share2 } from 'lucide-react'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { t } from '@/shared/i18n/t'
import type { Close, CloseArea, ClosePreview } from '../types'
import { SharePanel } from './SharePanel'

interface ShareDialogProps {
  close: Close
  preview: ClosePreview
  areas: CloseArea[]
  onClose: () => void
}

/** "شارك ختام اليوم": the card of a day closed earlier. */
export function ShareDialog({ onClose, ...card }: ShareDialogProps) {
  return (
    <FormDialog
      title={
        <>
          <Share2 aria-hidden="true" className="size-4 text-primary" />
          {t('close.share.title')}
        </>
      }
      description={t('close.share.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      <SharePanel {...card} leave={t('close.share.done')} onLeave={onClose} />
    </FormDialog>
  )
}
