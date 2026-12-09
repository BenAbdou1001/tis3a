import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppToaster } from '@/shared/components/common/AppToaster'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { toast, useToastStore } from '@/shared/stores/toast-store'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'

// Past sonner's 200 ms exit animation, so a closed toast is out of the DOM.
const EXIT_MS = 300

function setup() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  return { user }
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

// sonner adds a toast to its list in a zero-delay timeout.
function show(...args: Parameters<typeof toast>) {
  act(() => toast(...args))
  advance(1)
}

beforeEach(() => {
  stubBrowserGlobals()
  useToastStore.setState({ current: null })
})

afterEach(() => {
  vi.useRealTimers()
  restoreBrowserGlobals()
})

describe('AppToaster', () => {
  it('shows a plain toast for 2.4 s', () => {
    setup()
    render(<AppToaster />)

    show('Saved')
    expect(screen.getByText('Saved')).toBeVisible()

    advance(2300)
    expect(screen.getByText('Saved')).toBeInTheDocument()

    advance(100 + EXIT_MS)
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('keeps an action toast for 5 s', () => {
    setup()
    render(<AppToaster />)

    show('Removed', { action: { label: 'Undo', onClick: vi.fn() } })

    advance(4900)
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument()

    advance(100 + EXIT_MS)
    expect(screen.queryByText('Removed')).toBeNull()
  })

  it('runs the action once, however often it is pressed', async () => {
    const { user } = setup()
    const onClick = vi.fn()
    render(<AppToaster />)
    show('Removed', { action: { label: 'Undo', onClick } })

    const undo = screen.getByRole('button', { name: 'Undo' })
    await user.click(undo)
    await user.click(undo)

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('shows one toast at a time, the newest', () => {
    setup()
    render(<AppToaster />)

    show('First')
    show('Second')
    // Dismissing the first and unmounting it are two chained timers.
    advance(EXIT_MS)
    advance(EXIT_MS)

    expect(screen.queryByText('First')).toBeNull()
    expect(screen.getByText('Second')).toBeVisible()
  })

  it('announces politely', () => {
    setup()
    render(<AppToaster />)
    show('Saved')

    expect(screen.getByText('Saved').closest('[aria-live]')).toHaveAttribute(
      'aria-live',
      'polite',
    )
  })

  it('stays reachable while a modal dialog is open', async () => {
    const { user } = setup()
    const onClick = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <>
        <Dialog open onOpenChange={onOpenChange}>
          <DialogContent>
            <DialogTitle>Edit</DialogTitle>
            <DialogDescription>Fields</DialogDescription>
          </DialogContent>
        </Dialog>
        <AppToaster />
      </>,
    )
    show('Removed', { action: { label: 'Undo', onClick } })

    // Radix sets `pointer-events: none` on the body for a modal dialog; user-event refuses to click through it.
    await user.click(screen.getByRole('button', { name: 'Undo' }))

    expect(onClick).toHaveBeenCalledOnce()
  })
})
