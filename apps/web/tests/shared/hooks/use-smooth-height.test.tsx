import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSmoothHeight } from '@/shared/hooks/use-smooth-height'

function Box({ height }: { height: number }) {
  const ref = useSmoothHeight<HTMLDivElement>()
  return <div ref={ref} data-height={height} />
}

describe('useSmoothHeight', () => {
  // jsdom has no layout and no animations: the height comes from the box, the animation is a stand-in.
  let animate: ReturnType<typeof vi.fn>
  beforeEach(() => {
    animate = vi.fn(() => ({ playState: 'finished', cancel: vi.fn() }))
    Element.prototype.animate = animate as never
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
      function (this: HTMLElement) {
        return Number(this.dataset.height)
      },
    )
  })
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).animate
    vi.restoreAllMocks()
  })

  it('moves a box from the height it had to the one it has now, and only then', () => {
    const { rerender } = render(<Box height={100} />)
    rerender(<Box height={100} />)
    expect(animate).not.toHaveBeenCalled()
    rerender(<Box height={240} />)
    expect(animate).toHaveBeenCalledOnce()
    expect(animate.mock.calls[0]?.[0]).toMatchObject([
      { height: '100px' },
      { height: '240px' },
    ])
  })

  it('takes its new height at once for a visitor who asked for less motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as never)
    const { rerender } = render(<Box height={100} />)
    rerender(<Box height={240} />)
    expect(animate).not.toHaveBeenCalled()
  })
})
