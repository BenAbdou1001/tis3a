import { useEffect } from 'react'
import { useQuickAddStore } from '@/shared/stores/quick-add-store'

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

/**
 * FR-08: `n` opens quick add when nothing is being typed into and no dialog is open. `KeyN` also covers an Arabic
 * layout (ى on that key).
 */
export function useQuickAddShortcut() {
  const setOpen = useQuickAddStore((state) => state.setOpen)
  // Listens to the document, an external system.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        (event.key !== 'n' && event.code !== 'KeyN') ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.repeat ||
        event.isComposing ||
        event.defaultPrevented ||
        isTyping(event.target) ||
        document.querySelector('[role="dialog"], [role="alertdialog"]')
      ) {
        return
      }
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [setOpen])
}
