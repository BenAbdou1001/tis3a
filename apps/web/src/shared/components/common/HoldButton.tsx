import { useEffect, useRef, useState } from 'react'
import type { ComponentProps, KeyboardEvent } from 'react'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

/** How long the press is held before the action runs. */
export const HOLD_MS = 1200

const isPress = (event: KeyboardEvent) =>
  event.key === 'Enter' || event.key === ' '

/**
 * A button that acts only after it was held (pointer, Enter or Space); letting go early does nothing. A screen reader
 * sends a plain click, with no press behind it: that one acts at once.
 */
export function HoldButton({
  onHold,
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, 'onClick'> & { onHold: () => void }) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const stop = () => {
    window.clearTimeout(timer.current)
    timer.current = undefined
    setHolding(false)
  }
  const start = () => {
    if (timer.current !== undefined) {
      return
    }
    setHolding(true)
    timer.current = window.setTimeout(() => {
      stop()
      onHold()
    }, HOLD_MS)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <Button
      {...props}
      data-holding={holding || undefined}
      className={cn(
        'relative touch-none overflow-hidden select-none',
        className,
      )}
      onPointerDown={(event) => event.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onBlur={stop}
      // A long touch would open the context menu and cancel the press.
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (isPress(event)) {
          event.preventDefault()
          if (!event.repeat) {
            start()
          }
        }
      }}
      onKeyUp={(event) => {
        if (isPress(event)) {
          event.preventDefault()
          stop()
        }
      }}
      onClick={(event) => {
        if (event.detail === 0) {
          onHold()
        }
      }}
    >
      <span
        aria-hidden="true"
        className="hold-fill absolute inset-0 origin-left bg-foreground/25 rtl:origin-right"
      />
      <span className="relative">{children}</span>
    </Button>
  )
}
