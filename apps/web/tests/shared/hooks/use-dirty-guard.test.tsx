import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { toast } from '@/shared/stores/toast-store'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../mocks/browser-globals'

interface EditorProps {
  dirty: boolean
  onClose: () => void
}

function Editor({ dirty, onClose }: EditorProps) {
  const guard = useDirtyGuard(dirty, onClose)
  return (
    <>
      <Dialog open onOpenChange={guard.onOpenChange}>
        <DialogContent {...guard.contentProps}>
          <DialogTitle>Edit area</DialogTitle>
          <DialogDescription>Name and colour</DialogDescription>
          <Button onClick={guard.requestClose}>Cancel edit</Button>
        </DialogContent>
      </Dialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}

const ASK = 'تجاهل التغييرات؟'

describe('useDirtyGuard', () => {
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    [
      'the overlay',
      () => {
        const overlay = document.querySelector('[data-slot="dialog-overlay"]')
        return userEvent.click(overlay as Element)
      },
    ],
    [
      'the cancel button',
      () =>
        userEvent.click(screen.getByRole('button', { name: 'Cancel edit' })),
    ],
  ])('asks before %s closes a dialog with changes', async (_, close) => {
    const onClose = vi.fn()
    render(<Editor dirty onClose={onClose} />)

    await close()

    expect(screen.getByRole('alertdialog')).toHaveAccessibleName(ASK)
    expect(onClose).not.toHaveBeenCalled()
  })

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    [
      'the overlay',
      () => {
        const overlay = document.querySelector('[data-slot="dialog-overlay"]')
        return userEvent.click(overlay as Element)
      },
    ],
  ])('lets %s close a clean dialog at once', async (_, close) => {
    const onClose = vi.fn()
    render(<Editor dirty={false} onClose={onClose} />)

    await close()

    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('closes after the user confirms', async () => {
    const onClose = vi.fn()
    render(<Editor dirty onClose={onClose} />)

    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'تجاهل' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('keeps editing when the user cancels the question', async () => {
    const onClose = vi.fn()
    render(<Editor dirty onClose={onClose} />)

    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'إلغاء' }))

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('does not treat a click on a toast as leaving the dialog', async () => {
    const onClose = vi.fn()
    const onUndo = vi.fn()
    function Host() {
      const [dirty] = useState(true)
      return (
        <>
          <Editor dirty={dirty} onClose={onClose} />
          <AppToaster />
        </>
      )
    }
    render(<Host />)
    toast('Removed', { action: { label: 'Undo', onClick: onUndo } })

    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))

    expect(onUndo).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('dialog')).toBeVisible()
  })
})
