import { act, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FormDialog } from '@/shared/components/common/FormDialog'

const dialogs = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-slot=dialog-content]'),
  )
const form = (title: string) => (
  <StrictMode>
    <FormDialog
      key={title}
      title={title}
      description=""
      onOpenChange={() => {}}
    >
      {null}
    </FormDialog>
  </StrictMode>
)

describe('leaveOnScreen', () => {
  // jsdom has no animations: a stand-in whose end the test decides.
  let end: () => void
  beforeEach(() => {
    const finished = new Promise<void>((resolve) => (end = resolve))
    Element.prototype.animate = vi.fn() as never
    Element.prototype.getAnimations = vi.fn(() => [{ finished }]) as never
    Element.prototype.scrollTo = vi.fn() as never
  })
  afterEach(() => {
    const added = Element.prototype as Partial<Element>
    delete added.animate
    delete added.getAnimations
    delete added.scrollTo
  })

  it('shows a closed dialog out of reach until its exit ends', async () => {
    const { unmount } = render(form('one'))
    expect(dialogs()[0]?.style.animation).toBe('')
    unmount()
    await act(async () => {})
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(dialogs()[0]).toHaveAttribute('data-state', 'closed')
    await act(async () => end())
    expect(dialogs()).toHaveLength(0)
    // The next one opens with its entrance again.
    render(form('one'))
    expect(dialogs()[0]?.style.animation).toBe('')
  })

  it('lets a dialog that opens in its place take over', async () => {
    const { rerender, unmount } = render(form('one'))
    rerender(form('two'))
    await act(async () => {})
    expect(dialogs()).toHaveLength(1)
    expect(dialogs()[0]?.style.animation).toBe('none')
    unmount()
    await act(async () => end())
  })
})
