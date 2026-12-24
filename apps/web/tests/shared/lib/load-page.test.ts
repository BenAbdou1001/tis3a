import { describe, expect, it } from 'vitest'
import { loadPage } from '@/shared/lib/load-page'

describe('loadPage', () => {
  it('waits for the slowest query, a failed one included', async () => {
    let slow = () => {}
    let done = false
    const page = loadPage(
      Promise.reject(new Error('down')),
      new Promise<void>((resolve) => {
        slow = resolve
      }),
    ).then(() => {
      done = true
    })
    await new Promise((resolve) => setTimeout(resolve))
    expect(done).toBe(false)
    slow()
    await expect(page).resolves.toBeUndefined()
  })
})
