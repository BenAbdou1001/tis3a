import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/ui/sheet'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import { endSide } from '@/shared/lib/locale'

interface DetailsPanelProps {
  /** Accessible name of the panel. */
  label: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The button that opens it. */
  trigger: ReactNode
  /** Drawn only while open. */
  children: () => ReactNode
}

/** The details of a row or a cell, beside it on desktop and as a bottom sheet on phones. */
export function DetailsPanel({
  label,
  open,
  onOpenChange,
  trigger,
  children,
}: DetailsPanelProps) {
  const isDesktop = useIsDesktop()
  return isDesktop ? (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        aria-label={label}
        side={endSide()}
        align="start"
        sideOffset={12}
        collisionPadding={16}
        className="max-h-(--radix-popover-content-available-height) w-96 overflow-y-auto rounded-2xl bg-card p-2"
      >
        {children()}
      </PopoverContent>
    </Popover>
  ) : (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-card p-3"
      >
        <SheetTitle className="sr-only">{label}</SheetTitle>
        {children()}
        <SheetClose asChild>
          <Button variant="outline" className="min-h-11 shrink-0">
            {t('common.close')}
          </Button>
        </SheetClose>
      </SheetContent>
    </Sheet>
  )
}
