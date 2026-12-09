import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  TOAST_ACTION_MS,
  TOAST_MS,
  toast,
  useToastStore,
} from '@/shared/stores/toast-store'

afterEach(() => {
  useToastStore.setState({ current: null })
})

describe('toast store', () => {
  it('keeps a plain toast for 2.4 s', () => {
    toast('Saved')

    expect(useToastStore.getState().current).toMatchObject({
      message: 'Saved',
      durationMs: TOAST_MS,
    })
    expect(TOAST_MS).toBe(2400)
  })

  it('keeps a toast with an action for 5 s', () => {
    const onClick = vi.fn()
    toast('Removed', { action: { label: 'Undo', onClick } })

    expect(useToastStore.getState().current).toMatchObject({
      durationMs: TOAST_ACTION_MS,
      action: { label: 'Undo' },
    })
    expect(TOAST_ACTION_MS).toBe(5000)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('replaces the toast on screen with the newest one', () => {
    toast('First')
    const first = useToastStore.getState().current
    toast('Second')

    expect(useToastStore.getState().current?.message).toBe('Second')
    expect(useToastStore.getState().current?.id).toBeGreaterThan(first?.id ?? 0)
  })

  it('ignores the late close of a toast that was replaced', () => {
    toast('First')
    const first = useToastStore.getState().current
    toast('Second')

    useToastStore.getState().dismiss(first?.id ?? 0)
    expect(useToastStore.getState().current?.message).toBe('Second')

    useToastStore.getState().dismiss(useToastStore.getState().current?.id ?? 0)
    expect(useToastStore.getState().current).toBeNull()
  })
})
