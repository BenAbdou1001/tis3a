import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HOLD_MS, HoldButton } from '@/shared/components/common/HoldButton'

describe('HoldButton', () => {
  const onHold = vi.fn()
  beforeEach(() => {
    vi.useFakeTimers()
    onHold.mockReset()
    render(<HoldButton onHold={onHold}>حذف</HoldButton>)
  })
  afterEach(() => {
    vi.useRealTimers()
  })
  const button = () => screen.getByRole('button', { name: 'حذف' })
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

  it('acts once the press was held long enough', () => {
    fireEvent.pointerDown(button(), { button: 0 })
    wait(HOLD_MS)
    expect(onHold).toHaveBeenCalledOnce()
  })

  it('does nothing when let go early, even though a click follows', () => {
    fireEvent.pointerDown(button(), { button: 0 })
    wait(HOLD_MS / 2)
    fireEvent.pointerUp(button())
    fireEvent.click(button(), { detail: 1 })
    wait(HOLD_MS)
    expect(onHold).not.toHaveBeenCalled()
  })

  it('is held with Enter as with a pointer', () => {
    fireEvent.keyDown(button(), { key: 'Enter' })
    fireEvent.keyDown(button(), { key: 'Enter', repeat: true })
    wait(HOLD_MS)
    expect(onHold).toHaveBeenCalledOnce()
  })

  it('acts at once on a click with no press behind it, as a screen reader sends', () => {
    fireEvent.click(button(), { detail: 0 })
    expect(onHold).toHaveBeenCalledOnce()
  })
})
