import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'

interface GuideLaterProps {
  onClick: () => void
  /** Its words when it does more than put the guide off. */
  label?: string
}

/** The quiet way out, on the dark `GuideBar`. */
export function GuideLater({
  onClick,
  label = t('guide.later'),
}: GuideLaterProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="hover:bg-background/15 hover:text-background"
      onClick={onClick}
    >
      {label}
    </Button>
  )
}
