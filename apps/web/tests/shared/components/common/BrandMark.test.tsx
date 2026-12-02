import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BrandMark } from '@/shared/components/common/BrandMark'

describe('BrandMark', () => {
  it('draws the nine ring segments, the stem and the lapis dot', () => {
    const { container } = render(<BrandMark title="تسعة" />)

    expect(screen.getByRole('img', { name: 'تسعة' })).toBeInTheDocument()
    expect(container.querySelectorAll('path')).toHaveLength(9)
    expect(container.querySelector('circle')).toHaveClass('fill-primary')
  })

  it('is decorative without a title', () => {
    const { container } = render(<BrandMark />)

    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })
})
