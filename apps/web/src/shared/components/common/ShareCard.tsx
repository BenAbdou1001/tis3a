import { SHARE_LINK_MINUTES } from '@tis3a/contracts'
import type { ShareFormat } from '@tis3a/contracts'
import { Copy, Download, Share2 } from 'lucide-react'
import { Segmented } from '@/shared/components/common/Segmented'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'
import { canShareFile, saveFile } from '@/shared/lib/save-file'
import type { ShareImage } from '@/shared/lib/share-image'
import { cn } from '@/shared/lib/utils'
import { toast } from '@/shared/stores/toast-store'

interface ShareCardProps {
  format: ShareFormat
  onFormat: (format: ShareFormat) => void
  /** The query of the image in `format`. */
  image: { data?: ShareImage; isError: boolean; refetch: () => unknown }
  /** What the image shows, for those who do not see it. */
  alt: string
  /** The title of the share sheet and the line sent with the image. */
  title: string
  invite: string
  /** The button that leaves without sharing; none while the guide's bar holds it. */
  leave?: string
  onLeave?: () => void
  /** The image went out: shared, saved, or its link copied. */
  onUsed?: () => void
}

/** A share image (a closed day, a week): its format, the image itself, then share, save or link. */
export function ShareCard({
  format,
  onFormat,
  image: { data: image, isError, refetch },
  alt,
  title,
  invite,
  leave,
  onLeave,
  onUsed,
}: ShareCardProps) {
  const handleShare = async (file: File) => {
    try {
      await navigator.share({
        files: [file],
        title,
        // The address on the image cannot be tapped: this one can.
        text: `${invite}\n${window.location.origin}`,
      })
      onUsed?.()
    } catch {
      // Cancelling the share sheet is not an error worth a message.
    }
  }
  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast(t('close.share.copied'))
      onUsed?.()
    } catch {
      toast(t('common.failed'))
    }
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <Segmented
        label={t('close.share.format')}
        value={format}
        onValueChange={onFormat}
        options={[
          { value: 'story', label: t('close.share.story') },
          { value: 'post', label: t('close.share.post') },
        ]}
      />
      <figure
        className={cn(
          'max-w-full overflow-hidden rounded-xl border',
          format === 'story'
            ? 'aspect-[9/16] w-[min(16rem,27dvh)]'
            : 'aspect-[3/4] w-[min(20rem,36dvh)]',
        )}
      >
        {image ? (
          <img
            src={image.url}
            alt={alt}
            className="size-full animate-in fade-in-0"
          />
        ) : isError ? null : (
          <output aria-busy="true" aria-label={t('close.share.preparing')}>
            <Skeleton className="size-full rounded-none" />
          </output>
        )}
      </figure>
      {image ? (
        <div className="flex w-full flex-col gap-2">
          <div data-guide="share" className="flex w-full flex-wrap gap-2">
            {canShareFile(image.file) ? (
              <Button
                className="min-h-11 flex-1"
                onClick={() => void handleShare(image.file)}
              >
                <Share2 aria-hidden="true" />
                {t('close.share.share')}
              </Button>
            ) : null}
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => {
                saveFile(image.file)
                onUsed?.()
              }}
            >
              <Download aria-hidden="true" />
              {t('close.share.save')}
            </Button>
            <Button
              variant="outline"
              className="min-h-11 flex-1"
              onClick={() => void handleCopy(image.url)}
            >
              <Copy aria-hidden="true" />
              {t('close.share.copy')}
            </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            {t('close.share.linkNote', { minutes: SHARE_LINK_MINUTES })}
          </p>
        </div>
      ) : isError ? (
        <div role="alert" className="flex w-full flex-col items-center gap-3">
          <p className="text-sm">{t('close.share.failed')}</p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : (
        // As tall as the buttons and the line they become.
        <Skeleton className="h-17 w-full" />
      )}
      {leave ? (
        <Button variant="ghost" className="min-h-11" onClick={onLeave}>
          {leave}
        </Button>
      ) : null}
    </div>
  )
}
