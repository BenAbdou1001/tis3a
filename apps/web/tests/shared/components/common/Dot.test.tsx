import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dot } from '@/shared/components/common/Dot'

describe('Dot', () => {
  it('takes its colour from the swatch token and stays out of the accessibility tree', () => {
    const { container } = render(<Dot swatch="forest" />)
    const dot = container.firstElementChild
    expect(dot).toHaveClass('bg-swatch-forest')
    expect(dot).toHaveAttribute('aria-hidden', 'true')
  })

  it('accepts extra classes', () => {
    const { container } = render(<Dot swatch="rose" className="size-3" />)
    expect(container.firstElementChild).toHaveClass('size-3')
  })
})
