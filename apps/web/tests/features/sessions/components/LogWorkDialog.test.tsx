import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  AreaDto,
  SessionCreateRequest,
  SessionDto,
} from '@tis3a/contracts'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LogWorkDialog } from '@/features/sessions'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture, meFixture } from '../../../mocks/fixtures/auth'
import { dayFixture, sessionDtoFixture } from '../../../mocks/fixtures/sessions'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
// Friday 18 December 2026, 14:20 in Algiers; the week runs Monday 14 to Sunday 20.
const NOW = new Date('2026-12-18T13:20:00Z')

interface Options {
  areas?: AreaDto[]
  sessions?: SessionDto[]
}

function mockApi({ areas = areasFixture(), sessions = [] }: Options = {}) {
  const creates: SessionCreateRequest[] = []
  const deletes: string[] = []
  const me = meFixture({ onboarded: true })
  me.settings = { ...me.settings, timezone: 'Africa/Algiers', weekStartDow: 0 }
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: me })),
    http.get(url('/areas/list'), () => HttpResponse.json({ data: areas })),
    http.get(url('/tasks/list'), () =>
      HttpResponse.json({ data: [taskFixture()] }),
    ),
    http.get(url('/sessions/list'), () =>
      HttpResponse.json({ data: sessions }),
    ),
    http.get(url('/days/get/:date'), () =>
      HttpResponse.json({ data: dayFixture() }),
    ),
    http.post(url('/sessions/create'), async ({ request }) => {
      const body = (await request.json()) as SessionCreateRequest
      creates.push(body)
      return HttpResponse.json(
        {
          data: sessionDtoFixture({
            id: 'created',
            startMinute: body.startMinute,
            minutes: body.minutes,
          }),
        },
        { status: 201 },
      )
    }),
    http.delete(url('/sessions/delete/:id'), ({ params }) => {
      deletes.push(String(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return { creates, deletes }
}

const onClose = vi.fn()
const renderDialog = (block?: Parameters<typeof LogWorkDialog>[0]['block']) =>
  renderWithRouter(
    <>
      <LogWorkDialog onClose={onClose} block={block} />
      <AppToaster />
    </>,
  )
const form = async () => {
  await screen.findByRole('radiogroup', { name: 'المجال' })
  return screen.getByRole('dialog')
}
const toastText = async (text: string) => (await screen.findAllByText(text))[0]

describe('LogWorkDialog', () => {
  useFetchAdapter()
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW })
    stubBrowserGlobals()
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    onClose.mockReset()
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  it('shows a skeleton while the data loads', async () => {
    mockApi()
    server.use(
      http.get(url('/areas/list'), async () => {
        await delay('infinite')
        return HttpResponse.json({ data: [] })
      }),
    )
    await renderDialog()
    expect(await screen.findByLabelText('جارٍ التنفيذ…')).toBeVisible()
  })

  it('shows the catalogue message with a retry that loads the form', async () => {
    mockApi()
    let fail = true
    server.use(
      http.get(url('/areas/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('areas', 'notFound'), {
              status: 404,
            })
          : HttpResponse.json({ data: areasFixture() }),
      ),
    )
    const user = userEvent.setup()
    await renderDialog()
    expect(await screen.findByText('لم نعثر على هذا المجال.')).toBeVisible()
    fail = false
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await form()).toBeVisible()
  })

  it('says there is no area yet', async () => {
    mockApi({ areas: [] })
    await renderDialog()
    expect(await screen.findByText('لا مجالات بعد')).toBeVisible()
  })

  it('logs the 90 minutes before now by default and offers Undo', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderDialog()
    const dialog = await form()

    expect(
      within(dialog).getByText(
        'العمل · كتابة صفحة الهبوط · اليوم \u206612:50–14:20\u2069 (1 س 30 د)',
      ),
    ).toBeVisible()
    expect(
      await within(dialog).findByText(
        /تُحسب في بعد الظهر \(\u206612:50–14:40\u2069\)/,
      ),
    ).toBeVisible()
    await user.click(
      within(dialog).getByRole('button', { name: 'تسجيل العمل' }),
    )

    expect(await toastText('سُجّلت 1 س 30 د · العمل')).toBeVisible()
    expect(calls.creates).toEqual([
      {
        areaId: WORK_ID,
        taskId: taskFixture().id,
        date: '2026-12-18',
        startMinute: 770,
        minutes: 90,
      },
    ])
    expect(onClose).toHaveBeenCalled()
    await user.click(screen.getAllByRole('button', { name: 'تراجع' })[0]!)
    await waitFor(() => expect(calls.deletes).toEqual(['created']))
  })

  it('starts at a block first free minute, in its planned area', async () => {
    mockApi({
      sessions: [sessionDtoFixture({ startMinute: 780, minutes: 20 })],
    })
    await renderDialog({ start: 780, end: 880, areaId: areasFixture()[1]!.id })
    const dialog = await form()
    expect(
      within(dialog).getByRole('radio', { name: /الدراسة/ }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      within(dialog).getByText('الدراسة · اليوم \u206613:20–14:20\u2069 (1 س)'),
    ).toBeVisible()
  })

  it('clears an overlap once its fix is applied', async () => {
    mockApi({ sessions: [sessionDtoFixture()] })
    const user = userEvent.setup()
    await renderDialog()
    const dialog = await form()

    await user.click(within(dialog).getByRole('radio', { name: 'وقت مخصّص' }))
    const start = within(dialog).getByLabelText('وقت البداية')
    const end = within(dialog).getByLabelText('وقت النهاية')
    await user.clear(start)
    await user.type(start, '1310')
    await user.clear(end)
    await user.type(end, '13.40')
    expect(
      within(dialog).getByText('تتداخل مع جلستك \u206613:00–13:30\u2069.'),
    ).toBeVisible()
    expect(
      within(dialog).getByRole('button', { name: 'تسجيل العمل' }),
    ).toBeDisabled()

    await user.click(
      within(dialog).getByRole('button', { name: 'البدء بعد 13:30' }),
    )
    expect(
      within(dialog).queryByText('تتداخل مع جلستك \u206613:00–13:30\u2069.'),
    ).toBeNull()
    expect(start).toHaveValue('13:30')
    expect(end).toHaveValue('14:00')
    expect(
      within(dialog).getByRole('button', { name: 'تسجيل العمل' }),
    ).toBeEnabled()
  })

  it('turns a server overlap into the same problem with its fix', async () => {
    mockApi()
    server.use(
      http.post(url('/sessions/create'), () =>
        HttpResponse.json(
          errorFixture('sessions', 'overlap', {
            session: {
              id: 'other',
              date: '2026-12-18',
              startMinute: 13 * 60 + 50,
              minutes: 10,
            },
          }),
          { status: 422 },
        ),
      ),
    )
    const user = userEvent.setup()
    await renderDialog()
    const dialog = await form()
    await user.click(
      within(dialog).getByRole('button', { name: 'تسجيل العمل' }),
    )
    expect(
      await within(dialog).findByText(
        'تتداخل مع جلستك \u206613:50–14:00\u2069.',
      ),
    ).toBeVisible()
    expect(within(dialog).queryByRole('alert')).toBeNull()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('fixes an end in the future with now', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderDialog()
    const dialog = await form()
    await user.click(within(dialog).getByRole('radio', { name: 'وقت مخصّص' }))
    expect(within(dialog).getByLabelText('وقت البداية')).toHaveFocus()
    const end = within(dialog).getByLabelText('وقت النهاية')
    await user.clear(end)
    await user.type(end, '1500')
    await user.click(within(dialog).getByRole('button', { name: 'حتى الآن' }))
    expect(end).toHaveValue('14:20')
  })

  it('disables the days still ahead and re-defaults the times on another day', async () => {
    mockApi({
      sessions: [
        sessionDtoFixture({
          date: '2026-12-16',
          startMinute: 770,
          minutes: 30,
        }),
      ],
    })
    const user = userEvent.setup()
    await renderDialog()
    const dialog = await form()
    expect(
      within(dialog).getByRole('radio', {
        name: /السبت 19 ديسمبر، لم يأتِ بعد/,
      }),
    ).toBeDisabled()
    await user.click(
      within(dialog).getByRole('radio', { name: 'الأربعاء 16 ديسمبر' }),
    )
    expect(
      within(dialog).getByText(
        'العمل · كتابة صفحة الهبوط · الأربعاء \u206613:20–14:20\u2069 (1 س)',
      ),
    ).toBeVisible()
  })
  it('starts on the day it was opened for (the Week time log)', async () => {
    mockApi({
      sessions: [
        sessionDtoFixture({
          date: '2026-12-16',
          startMinute: 770,
          minutes: 30,
        }),
      ],
    })
    await renderWithRouter(
      <LogWorkDialog date="2026-12-16" onClose={onClose} />,
    )
    const dialog = await form()
    expect(
      within(dialog).getByRole('radio', { name: 'الأربعاء 16 ديسمبر' }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      within(dialog).getByText(
        'العمل · كتابة صفحة الهبوط · الأربعاء \u206613:20–14:20\u2069 (1 س)',
      ),
    ).toBeVisible()
  })
})
