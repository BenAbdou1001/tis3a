import { useEffect } from 'react'
import { toast as sonner } from 'sonner'
import { Toaster } from '@/shared/components/ui/sonner'
import { useToastStore } from '@/shared/stores/toast-store'

// The one toaster of the app: it draws whatever `toast()` put in the store, one at a time (newest replaces).
// sonner's list is `aria-live="polite"`, and Radix keeps live regions out of the `aria-hidden` it puts on the page
// behind an open dialog, so a toast is still announced there. Radix also sets `pointer-events: none` on the body
// while a dialog is open; each toast opts back in so Undo stays clickable.
export function AppToaster() {
  const current = useToastStore((state) => state.current)
  const dismiss = useToastStore((state) => state.dismiss)

  // Syncs the store to sonner, an external system; the cleanup removes a toast that a newer one replaces.
  useEffect(() => {
    if (!current) {
      return
    }
    const { id, message, action, durationMs } = current
    const key = `toast-${id}`
    let used = false
    sonner(message, {
      id: key,
      duration: durationMs,
      action: action && {
        label: action.label,
        onClick: () => {
          // A second tap while the toast animates out must not run the action again.
          if (!used) {
            used = true
            action.onClick()
          }
        },
      },
      onDismiss: () => dismiss(id),
      onAutoClose: () => dismiss(id),
    })
    return () => {
      sonner.dismiss(key)
    }
  }, [current, dismiss])

  return (
    <Toaster
      visibleToasts={1}
      // Clear of the guide's bar at the bottom of the page.
      className="toaster group [body:has([data-guide-bar])_&]:bottom-44! sm:[body:has([data-guide-bar])_&]:bottom-28!"
      toastOptions={{
        style: { pointerEvents: 'auto' },
        // The prototype's toast: ink on paper (inverted in dark), 12 px corners, a neutral shadow, and a flat underlined
        // action with an 8 px radius and a 44 px target. `!` beats sonner's own stylesheet.
        classNames: {
          toast:
            'rounded-xl! border-transparent! bg-foreground! text-background! shadow-lg!',
          actionButton:
            'min-h-11 min-w-11 rounded-lg! bg-transparent! font-medium text-background! underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2',
        },
      }}
    />
  )
}
