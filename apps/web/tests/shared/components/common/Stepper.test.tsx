import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Stepper } from '@/shared/components/common/Stepper'

describe('Stepper', () => {
  it('shows the value in a named group', () => {
    render(<Stepper value={4} onChange={vi.fn()} label="نقاط العمل" />)
    expect(screen.getByRole('group', { name: 'نقاط العمل' })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('4')
  })

  it('steps down and up by one', async () => {
    const onChange = vi.fn()
    render(<Stepper value={4} onChange={onChange} label="نقاط" />)
    await userEvent.click(screen.getByRole('button', { name: 'إنقاص' }))
    await userEvent.click(screen.getByRole('button', { name: 'زيادة' }))
    expect(onChange).toHaveBeenNthCalledWith(1, 3)
    expect(onChange).toHaveBeenNthCalledWith(2, 5)
  })

  it('disables the button that would pass min or max', () => {
    const { rerender } = render(
      <Stepper value={0} min={0} max={9} onChange={vi.fn()} label="نقاط" />,
    )
    expect(screen.getByRole('button', { name: 'إنقاص' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'زيادة' })).toBeEnabled()
    rerender(
      <Stepper value={9} min={0} max={9} onChange={vi.fn()} label="نقاط" />,
    )
    expect(screen.getByRole('button', { name: 'زيادة' })).toBeDisabled()
  })

  it('gives both buttons a 44 px target', () => {
    render(<Stepper value={1} onChange={vi.fn()} label="نقاط" />)
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveClass('size-11')
    }
  })
})
