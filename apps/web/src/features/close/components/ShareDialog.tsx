import { SHARE_LINK_MINUTES } from '@tis3a/contracts'
import type { ShareFormat } from '@tis3a/contracts'
import { Copy, Download, Share2 } from 'lucide-react'
import { useState } from 'react'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Segmented } from '@/shared/components/common/Segmented'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { useShareImage } from '../api/mutations'
import { cardFigures } from '../lib/card'
import { saveFile } from '@/shared/lib/save-file'
import { canShareFile } from '../lib/share'
import type { Close, CloseDay, ClosePreview } from '../types'
import { ShareCard } from './ShareCard'

interface ShareDialogProps {
  close: Close
  preview: ClosePreview
  day: CloseDay
  onClose: () => void
}

/** "شارك ختام اليوم" (FR-04, FR-05): format, live preview, then the image to share, save or link. */
export function ShareDialog({
  close,
  preview,
  day,
  onClose,
}: ShareDialogProps) {
  const [format, setFormat] = useState<ShareFormat>('story')
  const image = useShareImage(close.id, close.date)
  const ready = image.data

  const handleShare = async (file: File) => {
    try {
      await navigator.share({ files: [file], title: t('close.share.title') })
    } catch {
      // Cancelling the share sheet is not an error worth a message.
    }
  }
  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast(t('close.share.copied'))
    } catch {
      toast(t('common.failed'))
    }
  }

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
      <div className="flex flex-col items-center gap-4">
        <Segmented
          label={t('close.share.format')}
          value={format}
          onValueChange={(next) => {
            setFormat(next)
            image.reset()
          }}
          options={[
            { value: 'story', label: t('close.share.story') },
            { value: 'post', label: t('close.share.post') },
          ]}
        />
        <ShareCard
          format={format}
          date={close.date}
          figures={cardFigures(preview, close.note)}
          day={day}
        />
        {image.isPending ? (
          <output
            aria-busy="true"
            className="flex w-full flex-col items-center gap-2 text-sm text-muted-foreground"
          >
            <Skeleton className="h-11 w-full" />
            {t('close.share.preparing')}
          </output>
        ) : image.isError ? (
          <div role="alert" className="flex w-full flex-col items-center gap-3">
            <p className="text-sm">{t('close.share.failed')}</p>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => image.mutate(format)}
            >
              {t('common.retry')}
            </Button>
          </div>
        ) : ready ? (
          <div className="flex w-full flex-col gap-2">
            <div className="flex w-full flex-wrap gap-2">
              {canShareFile(ready.file) ? (
                <Button
                  className="min-h-11 flex-1"
                  onClick={() => void handleShare(ready.file)}
                >
                  <Share2 aria-hidden="true" />
                  {t('close.share.share')}
                </Button>
              ) : null}
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => saveFile(ready.file)}
              >
                <Download aria-hidden="true" />
                {t('close.share.save')}
              </Button>
              <Button
                variant="outline"
                className="min-h-11 flex-1"
                onClick={() => void handleCopy(ready.url)}
              >
                <Copy aria-hidden="true" />
                {t('close.share.copy')}
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              {t('close.share.linkNote', { minutes: SHARE_LINK_MINUTES })}
            </p>
          </div>
        ) : (
          <Button
            className="min-h-11 w-full"
            onClick={() => image.mutate(format)}
          >
            {t('close.share.prepare')}
          </Button>
        )}
        <Button variant="ghost" className="min-h-11" onClick={onClose}>
          {t('close.share.done')}
        </Button>
      </div>
    </FormDialog>
  )
}
