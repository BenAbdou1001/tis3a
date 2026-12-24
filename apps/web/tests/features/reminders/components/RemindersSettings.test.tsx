import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  PushSubscribeRequest,
  ReminderSettingsDto,
  ReminderSettingsUpdateRequest,
} from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrayerReminder, RemindersSettings } from '@/features/reminders'
import { pushState } from '@/features/reminders/lib/push'
import type { PushState } from '@/features/reminders/lib/push'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const ENDPOINT = 'https://push.example.com/send/abc'
const subscription: PushSubscribeRequest = {
  kind: 'webpush',
  endpoint: ENDPOINT,
  keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
}

// The browser side of push; the Notification API is stubbed per test.
vi.mock('@/features/reminders/lib/push', () => ({
  pushState: vi.fn(),
  subscribePush: vi.fn(() => Promise.resolve(subscription)),
  currentPushEndpoint: vi.fn(() => Promise.resolve(ENDPOINT)),
  dropPush: vi.fn(() => Promise.resolve()),
  refreshWorker: vi.fn(() => Promise.resolve()),
}))

const url = (path: string) => `${apiUrl}/v1${path}`

const settingsFixture = (
  overrides: Partial<ReminderSettingsDto> = {},
): ReminderSettingsDto => ({
  enabled: false,
  prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
  leadMinutes: 15,
  mutedUntil: null,
  ...overrides,
})

function mockApi(initial: ReminderSettingsDto = settingsFixture()) {
  let current = initial
  const calls = {
    puts: [] as ReminderSettingsUpdateRequest[],
    subscribed: [] as unknown[],
    deleted: [] as unknown[],
    mutes: [] as string[],
  }
  server.use(
    http.get(url('/reminders/settings'), () =>
      HttpResponse.json({ data: current }),
    ),
    http.put(url('/reminders/settings'), async ({ request }) => {
      const body = (await request.json()) as ReminderSettingsUpdateRequest
      calls.puts.push(body)
      current = {
        ...current,
        ...body,
        prayers: { ...current.prayers, ...body.prayers },
      }
      return HttpResponse.json({ data: current })
    }),
    http.post(url('/reminders/mute-today'), () => {
      calls.mutes.push('on')
      current = {
        ...current,
        mutedUntil: new Date(Date.now() + 60_000).toISOString(),
      }
      return HttpResponse.json({ data: current })
    }),
    http.delete(url('/reminders/mute-today'), () => {
      calls.mutes.push('off')
      current = { ...current, mutedUntil: null }
      return HttpResponse.json({ data: current })
    }),
    http.get(url('/reminders/vapid-key'), () =>
      HttpResponse.json({ data: { publicKey: 'vapid-public' } }),
    ),
    http.post(url('/reminders/subscriptions'), async ({ request }) => {
      calls.subscribed.push(await request.json())
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete(url('/reminders/subscriptions'), async ({ request }) => {
      calls.deleted.push(await request.json())
      return new HttpResponse(null, { status: 204 })
    }),
    http.get(url('/reminders/due'), () => HttpResponse.json({ data: null })),
  )
  return calls
}

function browser(state: PushState, answer: NotificationPermission = 'granted') {
  vi.mocked(pushState).mockReturnValue(state)
  const requestPermission = vi.fn(() => Promise.resolve(answer))
  vi.stubGlobal('Notification', { permission: state, requestPermission })
  return requestPermission
}

const master = () => screen.findByRole('switch', { name: 'ذكّرني قبل الصلاة' })

describe('RemindersSettings', () => {
  useFetchAdapter()
  beforeEach(() => stubBrowserGlobals())
  afterEach(() => {
    restoreBrowserGlobals()
    vi.clearAllMocks()
  })

  it('shows a pending state, then the master switch off', async () => {
    mockApi()
    browser('default')
    await renderWithRouter(
      <>
        <PrayerReminder prayer="fajr" />
        <RemindersSettings />
      </>,
    )
    expect(screen.getByText('جارٍ التنفيذ…')).toBeInTheDocument()
    expect(await master()).not.toBeChecked()
    expect(screen.queryByRole('switch', { name: /تذكير الفجر/ })).toBeNull()
    // What the reminders would do shows, and waits for the master switch.
    expect(screen.getByRole('combobox', { name: 'وقت التذكير' })).toBeDisabled()
    expect(
      screen.getByRole('switch', { name: 'كتم التذكير حتى الفجر' }),
    ).toBeDisabled()
  })

  it('shows the catalogue message with a retry when the settings fail to load', async () => {
    server.use(
      http.get(url('/reminders/settings'), () =>
        HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 }),
      ),
    )
    browser('default')
    await renderWithRouter(<RemindersSettings />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر تحميل إعدادات التذكير. ليست لديك صلاحية لهذا الإجراء.',
    )
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeVisible()
  })

  it('explains before asking for the permission, then subscribes when it is granted', async () => {
    const calls = mockApi()
    const requestPermission = browser('default', 'granted')
    await renderWithRouter(<RemindersSettings />)

    await userEvent.click(await master())

    const allow = await screen.findByRole('button', {
      name: 'اسمح بالإشعارات ليصلك التذكير والتطبيق مغلق',
    })
    expect(requestPermission).not.toHaveBeenCalled()
    await waitFor(() => expect(calls.puts).toEqual([{ enabled: true }]))

    await userEvent.click(allow)
    expect(requestPermission).toHaveBeenCalledOnce()
    await waitFor(() => expect(calls.subscribed).toEqual([subscription]))
    expect(screen.queryByText('ستظهر داخل التطبيق فقط')).toBeNull()
  })

  it('keeps reminders on in the app when the permission is denied', async () => {
    const calls = mockApi()
    browser('default', 'denied')
    await renderWithRouter(<RemindersSettings />)
    await userEvent.click(await master())
    await userEvent.click(
      await screen.findByRole('button', { name: /^اسمح بالإشعارات/ }),
    )

    expect(await screen.findByText('ستظهر داخل التطبيق فقط')).toBeVisible()
    expect(await master()).toBeChecked()
    expect(calls.subscribed).toEqual([])
  })

  it('deletes the server subscription when reminders are turned off', async () => {
    const calls = mockApi(settingsFixture({ enabled: true }))
    browser('granted')
    await renderWithRouter(<RemindersSettings />)

    await userEvent.click(await master())

    await waitFor(() => expect(calls.deleted).toEqual([{ endpoint: ENDPOINT }]))
    expect(calls.puts).toEqual([{ enabled: false }])
    expect(await master()).not.toBeChecked()
  })

  it('guides iOS Safari to add the app to the Home Screen', async () => {
    mockApi(settingsFixture({ enabled: true }))
    browser('ios-install')
    await renderWithRouter(<RemindersSettings />)
    expect(
      await screen.findByText('أضف التطبيق إلى الشاشة الرئيسية'),
    ).toBeVisible()
    expect(screen.getByText('ستظهر داخل التطبيق فقط')).toBeVisible()
  })

  it('saves one prayer and the lead time, with every prayer on and 15 minutes by default', async () => {
    const calls = mockApi(settingsFixture({ enabled: true }))
    browser('granted')
    // Radix Select reads these from the DOM; jsdom has neither.
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    await renderWithRouter(
      <>
        <PrayerReminder prayer="asr" />
        <RemindersSettings />
      </>,
    )

    const asr = await screen.findByRole('switch', { name: 'تذكير العصر 15 د' })
    expect(asr).toBeChecked()
    const lead = screen.getByRole('combobox', { name: 'وقت التذكير' })
    expect(lead).toHaveTextContent('قبل الصلاة بـ15 د')

    await userEvent.click(asr)
    await userEvent.click(lead)
    await userEvent.click(
      await screen.findByRole('option', { name: 'عند الأذان' }),
    )

    await waitFor(() =>
      expect(calls.puts).toEqual([
        { prayers: { asr: false } },
        { leadMinutes: 0 },
      ]),
    )
    expect(asr).not.toBeChecked()
  })

  it('mutes until Fajr and lifts it; a mute that has passed reads as off', async () => {
    const calls = mockApi(
      settingsFixture({ enabled: true, mutedUntil: '2020-01-01T05:00:00Z' }),
    )
    browser('granted')
    await renderWithRouter(<RemindersSettings />)
    const mute = await screen.findByRole('switch', {
      name: 'كتم التذكير حتى الفجر',
    })
    expect(mute).not.toBeChecked()
    await userEvent.click(mute)
    await waitFor(() => expect(calls.mutes).toEqual(['on']))
    await waitFor(() => expect(mute).toBeChecked())
    await userEvent.click(mute)
    await waitFor(() => expect(calls.mutes).toEqual(['on', 'off']))
    await waitFor(() => expect(mute).not.toBeChecked())
  })
})
