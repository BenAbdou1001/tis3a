import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'

function renderDialog(
  props: { isPending?: boolean; error?: string; tone?: 'neutral' } = {},
) {
  const onConfirm = vi.fn()
  const onOpenChange = vi.fn()
  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Archive “Hackathon”?"
      description="It can no longer be edited."
      confirmLabel="Archive"
      onConfirm={onConfirm}
      {...props}
    />,
  )
  return { onConfirm, onOpenChange }
}

describe('ConfirmDialog', () => {
  it('names the action and what will be lost', () => {
    renderDialog()

    expect(screen.getByRole('alertdialog')).toHaveAccessibleName(
      'Archive “Hackathon”?',
    )
    expect(screen.getByText('It can no longer be edited.')).toBeVisible()
  })

  it('confirms, or cancels without confirming', async () => {
    const { onConfirm, onOpenChange } = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Archive' }))
    expect(onConfirm).toHaveBeenCalledOnce()

    await userEvent.click(screen.getByRole('button', { name: 'إلغاء' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onConfirm).toHaveBeenCalledOnce()
  })

  it('waits while the action runs and explains a failure', () => {
    renderDialog({ isPending: true, error: 'The server cannot be reached.' })

    expect(screen.getByRole('button', { name: 'جارٍ التنفيذ…' })).toBeDisabled()
    expect(screen.getByText('The server cannot be reached.')).toBeVisible()
  })

  it('cannot be closed while the action runs', async () => {
    const { onOpenChange } = renderDialog({ isPending: true })

    expect(screen.getByRole('button', { name: 'إلغاء' })).toBeDisabled()
    await userEvent.keyboard('{Escape}')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('is red only when it deletes', () => {
    renderDialog()
    expect(screen.getByRole('button', { name: 'Archive' })).toHaveAttribute(
      'data-variant',
      'destructive',
    )
  })

  it('uses the primary button for a neutral confirmation', () => {
    renderDialog({ tone: 'neutral' })
    expect(screen.getByRole('button', { name: 'Archive' })).toHaveAttribute(
      'data-variant',
      'default',
    )
  })
})
