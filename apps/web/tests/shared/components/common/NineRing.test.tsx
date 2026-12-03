import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { NineRing } from '@/shared/components/common/NineRing'

const filledCount = (svg: HTMLElement) =>
  [...svg.querySelectorAll('path')].filter(
    (path) => path.getAttribute('opacity') === '1',
  ).length

describe('NineRing', () => {
  it('draws nine segments and fills as many as the value', () => {
    render(<NineRing value={4} />)
    const ring = screen.getByRole('img', { name: '4 من 9' })
    expect(ring.querySelectorAll('path')).toHaveLength(9)
    expect(filledCount(ring)).toBe(4)
  })

  it('clamps the value between 0 and 9', () => {
    render(<NineRing value={14} label="كاملة" />)
    expect(filledCount(screen.getByRole('img', { name: 'كاملة' }))).toBe(9)
  })

  it('uses the given label as its accessible name', () => {
    render(<NineRing value={0} label="لا نقاط" />)
    expect(screen.getByRole('img', { name: 'لا نقاط' })).toBeInTheDocument()
  })
})
