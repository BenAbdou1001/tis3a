import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from '@/shared/components/ui/sheet'
import { t } from '@/shared/i18n/t'
import { leaveOnScreen } from '@/shared/lib/leave-on-screen'
import { endSide } from '@/shared/lib/locale'

interface ListSheetProps {
  title: ReactNode
  onClose: () => void
  children: ReactNode
}

/** A whole list the page only shows the start of: at the end side, the full screen on phones. Mounted to open it. */
export function ListSheet({ title, onClose, children }: ListSheetProps) {
  return (
    <Sheet open onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent
        ref={leaveOnScreen}
        side={endSide()}
        showCloseButton={false}
        aria-describedby={undefined}
        className="w-full gap-6 overflow-y-auto bg-card p-5 sm:max-w-[520px] sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <SheetTitle className="flex min-w-0 items-center gap-2.5 text-xl font-medium">
            {title}
          </SheetTitle>
          <SheetClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 shrink-0 rounded-full"
              aria-label={t('common.close')}
            >
              <X aria-hidden="true" />
            </Button>
          </SheetClose>
        </div>
        {children}
      </SheetContent>
    </Sheet>
  )
}
