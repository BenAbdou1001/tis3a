import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReminderDueDto, ReminderSettingsDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReminderBanner } from '@/features/reminders'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { meFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

// Asr in Algiers at 14:22 (13:22 UTC); the reminder is due 15 minutes before.
const ASR = '2026-12-17T13:22:00.000Z'
const DUE_AT = new Date('2026-12-17T13:07:00.000Z')

function mockApi(enabled = true) {
  let dueCalls = 0
  const settings: ReminderSettingsDto = {
    enabled,
    prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    leadMinutes: 15,
    mutedUntil: null,
  }
  server.use(
    http.get(url('/reminders/settings'), () =>
      HttpResponse.json({ data: settings }),
    ),
    http.get(url('/me'), () =>
      HttpResponse.json({
        data: meFixture({
          settings: { ...meFixture().settings, timezone: 'Africa/Algiers' },
        }),
      }),
    ),
    http.get(url('/reminders/due'), () => {
      dueCalls += 1
      const left = Math.ceil((Date.parse(ASR) - Date.now()) / 60_000)
      const data: ReminderDueDto | null =
        left > 0 ? { prayer: 'asr', at: ASR, minutesTo: left } : null
      return HttpResponse.json({ data })
    }),
  )
  return { dueCalls: () => dueCalls }
}

describe('ReminderBanner', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(DUE_AT)
    window.sessionStorage.clear()
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  it('appears at the due time and goes at the prayer', async () => {
    mockApi()
    await renderWithRouter(<ReminderBanner />)

    expect(await screen.findByRole('status')).toHaveTextContent(
      'العصر بعد 15 د · 14:22',
    )

    await act(() => vi.advanceTimersByTimeAsync(15 * 60_000))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('stays hidden after a reload the same day once dismissed', async () => {
    mockApi()
    const first = await renderWithRouter(<ReminderBanner />)
    await userEvent.click(
      await screen.findByRole('button', { name: 'إخفاء التذكير' }),
    )
    expect(screen.queryByRole('status')).toBeNull()
    first.unmount()

    const api = mockApi()
    await renderWithRouter(<ReminderBanner />)
    await vi.waitFor(() => expect(api.dueCalls()).toBe(1))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('asks nothing and shows nothing while reminders are off', async () => {
    const api = mockApi(false)
    await renderWithRouter(<ReminderBanner />)
    await act(() => vi.advanceTimersByTimeAsync(2 * 60_000))
    expect(api.dueCalls()).toBe(0)
    expect(screen.queryByRole('status')).toBeNull()
  })
})
