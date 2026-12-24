import type { ReactNode } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { leaveOnScreen } from '@/shared/lib/leave-on-screen'

interface FormDialogProps {
  title: ReactNode
  /** Read to screen readers only: what the form edits. */
  description: string
  onOpenChange: (open: boolean) => void
  /** Spread from `useDirtyGuard`: a click on the Undo toast does not close the dialog. */
  contentProps?: { onInteractOutside: (event: Event) => void }
  children: ReactNode
}

// An always-open editor dialog (the caller mounts it to open it): card surface, 16 px corners, no corner X
// (Cancel and Escape close it).
export function FormDialog({
  title,
  description,
  onOpenChange,
  contentProps,
  children,
}: FormDialogProps) {
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        {...contentProps}
        ref={leaveOnScreen}
        showCloseButton={false}
        className="max-h-[90dvh] gap-4 overflow-y-auto rounded-2xl bg-card p-5 sm:max-w-[620px] sm:p-6"
      >
        <DialogHeader className="text-start">
          <DialogTitle className="flex items-center gap-2 text-base font-medium">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}
