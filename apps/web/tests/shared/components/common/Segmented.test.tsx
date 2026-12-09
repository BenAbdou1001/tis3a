import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Segmented } from '@/shared/components/common/Segmented'

const options = [
  { value: 'light', label: 'فاتح' },
  { value: 'dark', label: 'داكن' },
] as const

describe('Segmented', () => {
  it('marks the selected option', () => {
    render(
      <Segmented
        options={options}
        value="dark"
        onValueChange={vi.fn()}
        label="المظهر"
      />,
    )
    expect(screen.getByRole('radiogroup', { name: 'المظهر' })).toBeVisible()
    expect(screen.getByRole('radio', { name: 'داكن' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'فاتح' })).not.toBeChecked()
  })

  it('reports the option that was pressed', async () => {
    const onValueChange = vi.fn()
    render(
      <Segmented
        options={options}
        value="dark"
        onValueChange={onValueChange}
        label="المظهر"
      />,
    )
    await userEvent.click(screen.getByRole('radio', { name: 'فاتح' }))
    expect(onValueChange).toHaveBeenCalledWith('light')
  })

  it('keeps the selection when the selected option is pressed again', async () => {
    const onValueChange = vi.fn()
    render(
      <Segmented
        options={options}
        value="dark"
        onValueChange={onValueChange}
        label="المظهر"
      />,
    )
    await userEvent.click(screen.getByRole('radio', { name: 'داكن' }))
    expect(onValueChange).not.toHaveBeenCalled()
  })
})
