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

  it('marks the button at min or max, keeps it focusable and ignores its click', async () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Stepper value={0} min={0} max={9} onChange={onChange} label="نقاط" />,
    )
    const decrease = screen.getByRole('button', { name: 'إنقاص' })
    expect(decrease).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'زيادة' })).toHaveAttribute(
      'aria-disabled',
      'false',
    )
    decrease.focus()
    await userEvent.keyboard('{Enter}')
    expect(decrease).toHaveFocus()
    rerender(
      <Stepper value={9} min={0} max={9} onChange={onChange} label="نقاط" />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'زيادة' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('gives both buttons a 44 px target', () => {
    render(<Stepper value={1} onChange={vi.fn()} label="نقاط" />)
    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveClass('size-11')
    }
  })
})
