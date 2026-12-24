import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useListMotion } from '@/shared/hooks/use-list-motion'

function List({ rows }: { rows: string[] }) {
  const ref = useListMotion<HTMLUListElement>()
  return (
    <ul ref={ref}>
      {rows.map((row) => (
        <li key={row}>{row}</li>
      ))}
    </ul>
  )
}

describe('useListMotion', () => {
  // jsdom has no animations: a stand-in whose end the test decides.
  let end: () => void
  let animate: ReturnType<typeof vi.fn>
  beforeEach(() => {
    const finished = new Promise<void>((resolve) => (end = resolve))
    animate = vi.fn(() => ({ finished }))
    Element.prototype.animate = animate as never
  })
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).animate
  })

  it('keeps a removed row out of reach until it has faded, then takes it out', async () => {
    const { rerender } = render(<List rows={['a', 'b']} />)
    rerender(<List rows={['b']} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByText('a')).toHaveAttribute('aria-hidden', 'true')
    await act(async () => end())
    expect(screen.queryByText('a')).toBeNull()
  })

  it('moves nothing for a visitor who asked for less motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as never)
    const { rerender } = render(<List rows={['a', 'b']} />)
    rerender(<List rows={['b', 'c']} />)
    expect(screen.queryByText('a')).toBeNull()
    expect(animate).not.toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})
