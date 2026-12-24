import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { toast } from 'sonner'
import { server } from './mocks/server'

// There is no Start request context in unit tests, so no cookie to forward.
const request = vi.hoisted(() => ({}))
vi.mock('@tanstack/react-start/server', () => ({
  getRequestHeader: vi.fn((): string | undefined => undefined),
  // One stable object stands for the request; the refresh of a request is keyed on it.
  getRequest: vi.fn(() => request),
  appendResponseHeader: vi.fn(),
}))

// GSAP's ScrollTrigger reads matchMedia when it registers (at import); jsdom has none. A baseline that matches nothing;
// tests that need a theme still stub their own (browser-globals.ts).
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    }),
  })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  // sonner keeps its toasts in a module-level store that a new toaster replays: dismissed, none leak into the next test.
  toast.dismiss()
})
afterAll(async () => {
  server.close()
  // sonner removes a closed toast 200 ms later, even once unmounted: let that timer run while `window` still exists.
  if (toast.getHistory().length > 0) {
    await new Promise((done) => setTimeout(done, 250))
  }
})
