import { afterEach, describe, expect, it, vi } from 'vitest'
import { refreshWorker } from '@/features/reminders/lib/push'
import { env } from '@/shared/lib/env'

const ORIGIN = 'http://localhost:3000'
const CURRENT = `${ORIGIN}/sw.js?api=${encodeURIComponent(env.VITE_API_URL)}`

function stubWorker(scriptURL: string | undefined) {
  const register = vi.fn(() => Promise.resolve())
  vi.stubGlobal('navigator', {
    serviceWorker: {
      getRegistration: () =>
        Promise.resolve(scriptURL ? { active: { scriptURL } } : undefined),
      register,
    },
  })
  return register
}

describe('refreshWorker', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('moves a worker registered without the API origin to the current URL', async () => {
    const register = stubWorker(`${ORIGIN}/sw.js`)
    await refreshWorker()
    expect(register).toHaveBeenCalledWith(
      `/sw.js?api=${encodeURIComponent(env.VITE_API_URL)}`,
    )
  })

  it('leaves an up-to-date worker alone', async () => {
    const register = stubWorker(CURRENT)
    await refreshWorker()
    expect(register).not.toHaveBeenCalled()
  })

  it('registers nothing when the browser has no worker', async () => {
    const register = stubWorker(undefined)
    await refreshWorker()
    expect(register).not.toHaveBeenCalled()
  })
})
