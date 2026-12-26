import { act } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNow } from '@/shared/hooks/use-now'

const RECEIVED = Date.parse('2026-06-18T09:00:10.900Z')

function Clock() {
  return <p>{Math.floor(useNow(RECEIVED, 1000) / 1000) % 60}</p>
}

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: RECEIVED })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('matches the page of the server though time has passed, then moves on', async () => {
    const page = document.createElement('div')
    vi.setSystemTime(RECEIVED + 200)
    page.innerHTML = renderToString(<Clock />)
    expect(page).toHaveTextContent('10')

    vi.setSystemTime(RECEIVED + 1500)
    const onRecoverableError = vi.fn()
    const root = await act(() =>
      hydrateRoot(page, <Clock />, { onRecoverableError }),
    )
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(page).toHaveTextContent('12')
    act(() => void vi.advanceTimersByTime(1000))
    expect(page).toHaveTextContent('13')
    act(() => root.unmount())
  })
})
