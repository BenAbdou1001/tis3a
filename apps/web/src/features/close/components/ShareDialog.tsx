import { Share2 } from 'lucide-react'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { t } from '@/shared/i18n/t'
import type { Close } from '../types'
import { SharePanel } from './SharePanel'

interface ShareDialogProps {
  close: Close
  onClose: () => void
}

/** "شارك ختام اليوم": the image of a day closed earlier. */
export function ShareDialog({ close, onClose }: ShareDialogProps) {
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
      <SharePanel
        close={close}
        leave={t('close.share.done')}
        onLeave={onClose}
      />
    </FormDialog>
  )
}
