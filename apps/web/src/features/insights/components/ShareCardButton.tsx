import { Share2 } from 'lucide-react'
import { useState } from 'react'
import type { RefObject } from 'react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { elementImage } from '@/shared/lib/element-image'
import { canShareFile, saveFile } from '@/shared/lib/save-file'
import { cn } from '@/shared/lib/utils'
import { toast } from '@/shared/stores/toast-store'
import type { InsightsCard } from '../types'

interface ShareCardButtonProps {
  card: InsightsCard
  openCard: RefObject<HTMLElement | null>
  className?: string
}

/** The open card as an image: to the system's share sheet, or a download where there is none. */
export function ShareCardButton({
  card,
  openCard,
  className,
}: ShareCardButtonProps) {
  const [busy, setBusy] = useState(false)
  const handleShare = async () => {
    if (!openCard.current) {
      return
    }
    setBusy(true)
    try {
      const file = await elementImage(
        openCard.current,
        `tis3a-insights-${card.id}.png`,
      )
      if (canShareFile(file)) {
        await navigator.share({ files: [file], title: card.title })
      } else {
        saveFile(file)
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        toast(t('common.failed'))
      }
    } finally {
      setBusy(false)
    }
  }
  return (
    <Button
      variant="ghost"
      disabled={busy}
      onClick={() => void handleShare()}
      className={cn(
        'min-h-11 shrink-0 rounded-xl bg-background px-5 text-base font-normal',
        className,
      )}
    >
      <Share2 aria-hidden="true" />
      {t('insights.share')}
    </Button>
  )
}
