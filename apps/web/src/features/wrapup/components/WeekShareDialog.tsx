import { Share2 } from 'lucide-react'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { t } from '@/shared/i18n/t'
import { WeekSharePanel } from './WeekSharePanel'

interface WeekShareDialogProps {
  weekStart: string
  onClose: () => void
}

/** "شارك أسبوعك": the image of a week, from its recap or from Today. */
export function WeekShareDialog({ weekStart, onClose }: WeekShareDialogProps) {
  return (
    <FormDialog
      title={
        <>
          <Share2 aria-hidden="true" className="size-4 text-primary" />
          {t('wrapup.share.title')}
        </>
      }
      description={t('close.share.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      <WeekSharePanel
        weekStart={weekStart}
        leave={t('close.share.done')}
        onLeave={onClose}
      />
    </FormDialog>
  )
}
