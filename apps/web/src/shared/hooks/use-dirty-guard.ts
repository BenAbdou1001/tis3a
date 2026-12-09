import { useState } from 'react'
import { t } from '@/shared/i18n/t'

// A click on a toast (Undo) is outside the dialog for Radix; it must not count as closing the dialog.
function ignoreToastClick(event: Event) {
  if (
    event.target instanceof Element &&
    event.target.closest('[data-sonner-toaster]')
  ) {
    event.preventDefault()
  }
}

/**
 * Closing a dialog or sheet with unsaved changes asks "تجاهل التغييرات؟" first; a clean one closes at once.
 *
 * ```tsx
 * const guard = useDirtyGuard(form.isDirty, () => setOpen(false))
 * <Dialog open={open} onOpenChange={guard.onOpenChange}>   // Escape, overlay and the X
 *   <DialogContent {...guard.contentProps}>
 *     <Button onClick={guard.requestClose}>…</Button>      // Cancel
 * <ConfirmDialog {...guard.confirmProps} />
 * ```
 *
 * `onClose` closes the dialog for real; the hook calls it when the user confirms, or at once when nothing changed.
 */
export function useDirtyGuard(dirty: boolean, onClose: () => void) {
  const [asking, setAsking] = useState(false)

  const requestClose = () => {
    if (dirty) {
      setAsking(true)
    } else {
      onClose()
    }
  }

  return {
    requestClose,
    /** For the dialog root; only a close request (`false`) is guarded, the caller opens it itself. */
    onOpenChange: (open: boolean) => {
      if (!open) {
        requestClose()
      }
    },
    /** Spread on `DialogContent` / `SheetContent`. */
    contentProps: { onInteractOutside: ignoreToastClick },
    /** Spread on `ConfirmDialog`. */
    confirmProps: {
      open: asking,
      onOpenChange: setAsking,
      title: t('common.dirty.title'),
      description: t('common.dirty.description'),
      confirmLabel: t('common.dirty.confirm'),
      // Discarding edits is not a delete: no red button.
      tone: 'neutral' as const,
      onConfirm: () => {
        setAsking(false)
        onClose()
      },
    },
  }
}
