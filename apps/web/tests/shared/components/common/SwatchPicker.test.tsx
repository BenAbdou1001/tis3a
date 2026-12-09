import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SwatchPicker } from '@/shared/components/common/SwatchPicker'

describe('SwatchPicker', () => {
  it('offers the eight swatches and checks the current one', () => {
    render(<SwatchPicker value="teal" onChange={vi.fn()} label="لون المجال" />)
    const group = screen.getByRole('radiogroup', { name: 'لون المجال' })
    expect(group).toBeVisible()
    expect(screen.getAllByRole('radio')).toHaveLength(8)
    expect(screen.getByRole('radio', { name: 'أخضر مزرق' })).toBeChecked()
  })

  it('reports the swatch that was chosen', async () => {
    const onChange = vi.fn()
    render(<SwatchPicker value="teal" onChange={onChange} label="لون المجال" />)
    await userEvent.click(screen.getByRole('radio', { name: 'قرميدي' }))
    expect(onChange).toHaveBeenCalledWith('brick')
  })

  it('moves between swatches with the arrow keys', async () => {
    const onChange = vi.fn()
    render(
      <SwatchPicker value="violet" onChange={onChange} label="لون المجال" />,
    )
    screen.getByRole('radio', { name: 'بنفسجي' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenCalledWith('slate')
  })

  it('draws each swatch in its own token colour', () => {
    const { container } = render(
      <SwatchPicker value="violet" onChange={vi.fn()} label="لون المجال" />,
    )
    expect(container.querySelector('.bg-swatch-khaki')).not.toBeNull()
    expect(container.querySelectorAll('[class*="bg-swatch-"]')).toHaveLength(8)
  })
})
