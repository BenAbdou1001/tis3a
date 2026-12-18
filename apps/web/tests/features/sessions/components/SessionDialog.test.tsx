import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionDialog, TodaySessions } from '@/features/sessions'
import { toSession } from '@/features/sessions/api/mappers'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { sessionDtoFixture } from '../../../mocks/fixtures/sessions'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const toastText = async (text: string) => (await screen.findAllByText(text))[0]

function mockApi() {
  const calls = { deletes: [] as string[], restores: [] as string[] }
  server.use(
    http.delete(url('/sessions/delete/:id'), ({ params }) => {
      calls.deletes.push(String(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(url('/sessions/restore/:id'), ({ params }) => {
      calls.restores.push(String(params.id))
      return HttpResponse.json({ data: sessionDtoFixture() })
    }),
  )
  return calls
}

describe('SessionDialog', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the area, task and times of the session', async () => {
    mockApi()
    const session = toSession(
      sessionDtoFixture({ taskTitle: 'كتابة صفحة الهبوط' }),
    )
    await renderWithRouter(
      <SessionDialog session={session} onClose={vi.fn()} />,
    )
    expect(
      await screen.findByRole('heading', { name: 'العمل · 13:00–13:30' }),
    ).toBeVisible()
    expect(screen.getByText('كتابة صفحة الهبوط')).toBeVisible()
    expect(screen.getByText('30 د')).toBeVisible()
  })

  it('deletes at once and restores it from the toast Undo', async () => {
    const calls = mockApi()
    const onClose = vi.fn()
    const session = toSession(sessionDtoFixture())
    const user = userEvent.setup()
    await renderWithRouter(
      <>
        <SessionDialog session={session} onClose={onClose} />
        <AppToaster />
      </>,
    )
    await user.click(await screen.findByRole('button', { name: 'حذف الجلسة' }))

    expect(await toastText('حُذفت الجلسة')).toBeVisible()
    expect(calls.deletes).toEqual([session.id])
    expect(onClose).toHaveBeenCalled()
    await user.click(screen.getAllByRole('button', { name: 'تراجع' })[0]!)
    await waitFor(() => expect(calls.restores).toEqual([session.id]))
  })

  it('keeps the dialog open with the catalogue message when the delete fails', async () => {
    mockApi()
    server.use(
      http.delete(url('/sessions/delete/:id'), () =>
        HttpResponse.json(errorFixture('sessions', 'notFound'), {
          status: 404,
        }),
      ),
    )
    const onClose = vi.fn()
    const user = userEvent.setup()
    await renderWithRouter(
      <SessionDialog
        session={toSession(sessionDtoFixture())}
        onClose={onClose}
      />,
    )
    await user.click(await screen.findByRole('button', { name: 'حذف الجلسة' }))
    expect(
      await screen.findByText('لم نعثر على هذه الجلسة أو مجالها أو مهمتها.'),
    ).toBeVisible()
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('TodaySessions', () => {
  useFetchAdapter()
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-12-18T13:20:00Z'),
    })
    stubBrowserGlobals()
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  const mockList = (sessions: ReturnType<typeof sessionDtoFixture>[]) => {
    const me = meFixture({ onboarded: true })
    me.settings = {
      ...me.settings,
      timezone: 'Africa/Algiers',
      weekStartDow: 0,
    }
    server.use(
      http.get(url('/me'), () => HttpResponse.json({ data: me })),
      http.get(url('/areas/list'), () =>
        HttpResponse.json({ data: areasFixture() }),
      ),
      http.get(url('/sessions/list'), () =>
        HttpResponse.json({ data: sessions }),
      ),
    )
  }

  it('says no session is logged today yet', async () => {
    mockList([sessionDtoFixture({ date: '2026-12-17' })])
    await renderWithRouter(<TodaySessions />)
    expect(await screen.findByText('لم تُسجَّل جلسات اليوم بعد.')).toBeVisible()
  })

  it('opens the session dialog from today list', async () => {
    mockList([sessionDtoFixture()])
    const user = userEvent.setup()
    await renderWithRouter(<TodaySessions />)
    await user.click(
      await screen.findByRole('button', {
        name: /13:00–13:30.*العمل/,
      }),
    )
    expect(
      await screen.findByRole('heading', { name: 'العمل · 13:00–13:30' }),
    ).toBeVisible()
  })

  it('keeps the dialog closed after a delete and its Undo', async () => {
    const session = sessionDtoFixture()
    let listed = [session]
    mockList([])
    server.use(
      http.get(url('/sessions/list'), () =>
        HttpResponse.json({ data: listed }),
      ),
      http.delete(url('/sessions/delete/:id'), () => {
        listed = []
        return new HttpResponse(null, { status: 204 })
      }),
      http.post(url('/sessions/restore/:id'), () => {
        listed = [session]
        return HttpResponse.json({ data: session })
      }),
    )
    const user = userEvent.setup()
    await renderWithRouter(
      <>
        <TodaySessions />
        <AppToaster />
      </>,
    )
    await user.click(
      await screen.findByRole('button', { name: /13:00–13:30.*العمل/ }),
    )
    await user.click(await screen.findByRole('button', { name: 'حذف الجلسة' }))
    await user.click(
      (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!,
    )

    expect(
      await screen.findByRole('button', { name: /13:00–13:30.*العمل/ }),
    ).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows the error with a retry', async () => {
    mockList([])
    server.use(
      http.get(url('/sessions/list'), () =>
        HttpResponse.json(errorFixture('sessions', 'outOfWindow'), {
          status: 422,
        }),
      ),
    )
    await renderWithRouter(<TodaySessions />)
    expect(
      await screen.findByText('سجّل عملًا من هذا الأسبوع فقط، حتى 7 أيام مضت.'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'إعادة المحاولة' })).toBeVisible()
  })
})
