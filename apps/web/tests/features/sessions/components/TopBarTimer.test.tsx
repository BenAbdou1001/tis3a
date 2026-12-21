import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { TaskUpdateRequest, TimerDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinishPromptDialog, TopBarTimer } from '@/features/sessions'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture } from '../../../mocks/fixtures/areas'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { sessionDtoFixture } from '../../../mocks/fixtures/sessions'
import { timerFixture } from '../../../mocks/fixtures/today'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
// 18 June 2026, 14:20 in Algiers; the fixture timer started at 14:00.
const NOW = new Date('2026-06-18T13:20:00Z')
const STARTED = '2026-06-18T13:00:00.000Z'

/** The server's timer: `null` once stopped; built per request so `serverNow` follows the faked clock. */
let onServer: Partial<TimerDto> | null

function mockApi() {
  server.use(
    http.get(url('/sessions/timer'), () =>
      HttpResponse.json({
        data: onServer
          ? timerFixture({ ...onServer, serverNow: new Date().toISOString() })
          : null,
      }),
    ),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
  )
}

// The top bar's timer and the shell's dialog, on a page other than Today (the test router sits at "/").
async function renderShell() {
  await renderWithRouter(
    <>
      <TopBarTimer />
      <FinishPromptDialog />
      <AppToaster />
    </>,
  )
}

const chip = () =>
  screen.findByRole('link', { name: /^جلسة جارية، العمل 20:00،/ })

describe('TopBarTimer', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    onServer = { startedAt: STARTED }
    useFinishPromptStore.setState({ pending: null })
    document.title = 'تسعة · tis3a'
    mockApi()
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  it('shows nothing without a running timer', async () => {
    onServer = null
    await renderShell()
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'إيقاف الجلسة' })).toBeNull(),
    )
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('says when the timer cannot be read, and retries', async () => {
    const user = userEvent.setup()
    let fail = true
    server.use(
      http.get(url('/sessions/timer'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 })
          : HttpResponse.json({
              data: timerFixture({
                startedAt: STARTED,
                serverNow: new Date().toISOString(),
              }),
            }),
      ),
    )
    await renderShell()
    const retry = await screen.findByRole('button', {
      name: 'تعذّر تحميل المؤقت، إعادة المحاولة',
    })
    fail = false
    await user.click(retry)
    expect(await chip()).toBeVisible()
    expect(screen.queryByRole('button', { name: /تعذّر/ })).toBeNull()
  })

  it('shows the area and the running time, links to Today and titles the tab', async () => {
    await renderShell()
    const link = await chip()
    expect(link).toHaveAttribute('href', '/today')
    expect(within(link).getByText('العمل')).toBeInTheDocument()
    expect(within(link).getByText('20:00')).toBeVisible()
    expect(document.title).toBe('⏱ 20:00 · تسعة')
  })

  it('counts a countdown down', async () => {
    onServer = { startedAt: STARTED, targetMinutes: 30 }
    await renderShell()
    expect(
      await screen.findByRole('link', { name: /^جلسة جارية، العمل 10:00،/ }),
    ).toBeVisible()
  })

  it('a stop saved on a task asks the finish question as a dialog; yes marks it done', async () => {
    const user = userEvent.setup()
    let update: TaskUpdateRequest | undefined
    server.use(
      http.post(url('/sessions/timer/stop'), () => {
        onServer = null
        return HttpResponse.json({
          data: {
            discarded: false,
            session: sessionDtoFixture({
              taskId: 'task-1',
              taskTitle: 'كتابة صفحة الهبوط',
              minutes: 20,
              source: 'timer',
            }),
            askFinishTask: true,
          },
        })
      }),
      http.put(url('/tasks/update/:id'), async ({ request, params }) => {
        expect(params.id).toBe('task-1')
        update = (await request.json()) as TaskUpdateRequest
        return HttpResponse.json({ data: {} })
      }),
    )
    await renderShell()
    await chip()
    await user.click(screen.getByRole('button', { name: 'إيقاف الجلسة' }))
    const dialog = await screen.findByRole('dialog', {
      name: 'هل أنهيت «كتابة صفحة الهبوط»؟',
    })
    await waitFor(() => expect(screen.queryByRole('link')).toBeNull())
    expect(document.title).toBe('تسعة · tis3a')
    await user.click(
      within(dialog).getByRole('button', { name: 'نعم، أنجزتها' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(update).toEqual({ done: true })
  })

  it('"not yet" closes the question and changes nothing', async () => {
    const user = userEvent.setup()
    useFinishPromptStore.setState({
      pending: { taskId: 'task-1', taskTitle: 'كتابة صفحة الهبوط' },
    })
    await renderShell()
    await user.click(await screen.findByRole('button', { name: 'ليس بعد' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(useFinishPromptStore.getState().pending).toBeNull()
  })

  it('a stop under 5 minutes saves nothing; Undo restores the timer with its original start', async () => {
    const user = userEvent.setup()
    let token: unknown
    server.use(
      http.post(url('/sessions/timer/stop'), () => {
        onServer = null
        return HttpResponse.json({
          data: { discarded: true, restoreToken: 'tok' },
        })
      }),
      http.post(url('/sessions/timer/restore'), async ({ request }) => {
        token = ((await request.json()) as { restoreToken: string })
          .restoreToken
        onServer = { startedAt: STARTED }
        return HttpResponse.json({ data: timerFixture({ startedAt: STARTED }) })
      }),
    )
    await renderShell()
    await chip()
    await user.click(screen.getByRole('button', { name: 'إيقاف الجلسة' }))
    const undo = (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!
    expect(screen.getAllByText('أقل من 5 دقائق، فلم تُحفظ')[0]).toBeVisible()
    await waitFor(() => expect(screen.queryByRole('link')).toBeNull())
    await act(() => user.click(undo))
    // Still 20:00: the restored timer keeps its original start.
    expect(await chip()).toBeVisible()
    expect(token).toBe('tok')
  })
})
