import { afterEach, describe, expect, it } from 'vitest'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'

const store = () => useFirstWeekStore.getState()

describe('useFirstWeekStore', () => {
  afterEach(() => store().reset())

  it('keeps what one user did', () => {
    store().update('user-1', { step: 1 })
    store().update('user-1', { today: 'home' })
    expect(store().week).toMatchObject({ step: 1, today: 'home' })
  })

  it('never hands it to another user of this browser', () => {
    store().update('user-1', { step: 4, from: '2026-12-27' })
    store().update('user-2', { today: 'session' })
    expect(store()).toMatchObject({
      owner: 'user-2',
      week: { step: null, from: null, values: null, today: 'session' },
    })
  })
})
