import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { CloseCreateRequest } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EveningReview } from '@/features/close'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useToastStore } from '@/shared/stores/toast-store'
import type { CloseDay } from '@/features/close'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import {
  CLOSE_ID,
  closeFixture,
  closePreviewFixture,
} from '../../../mocks/fixtures/closes'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const PNG_URL = `${apiUrl}/v1/share/token.png`

const day = (overrides: Partial<CloseDay> = {}): CloseDay => ({
  date: '2026-06-18',
  afterIsha: true,
  sessions: [
    { start: 480, minutes: 60 },
    { start: 730, minutes: 45 },
    { start: 840, minutes: 30 },
  ],
  prayers: [255, 785, 1010, 1211, 1305],
  habits: [
    {
      id: 'quran',
      name: 'القرآن',
      swatch: 'forest',
      start: 300,
      end: 330,
      status: 'done',
    },
    {
      id: 'sport',
      name: 'رياضة',
      swatch: 'teal',
      start: 900,
      end: 930,
      status: 'missed',
    },
  ],
  areas: [
    { id: WORK_ID, name: 'العمل', swatch: 'violet' },
    { id: STUDY_ID, name: 'الدراسة', swatch: 'slate' },
  ],
  openTasks: 1,
  now: Date.parse('2026-06-18T22:00:00+01:00'),
  ...overrides,
})

async function renderReview(overrides: Partial<CloseDay> = {}) {
  return renderWithRouter(
    <>
      <EveningReview
        day={day(overrides)}
        habitCheck={(habit) => (
          <button type="button">{`تحقق ${habit.name}`}</button>
        )}
      />
      <AppToaster />
    </>,
  )
}

const preview = (data = closePreviewFixture()) =>
  http.get(url('/closes/preview/:date'), () => HttpResponse.json({ data }))

async function openDialog() {
  await userEvent.click(
    await screen.findByRole('button', { name: 'ختام اليوم' }),
  )
  return screen.findByRole('dialog', { name: /ختام اليوم/ })
}

/** Closes with `mode`, answering the create with a close (its note echoed) and the next preview as closed. */
function mockCreate() {
  const bodies: CloseCreateRequest[] = []
  let closed = false
  server.use(
    http.get(url('/closes/preview/:date'), () =>
      HttpResponse.json({
        data: closePreviewFixture({ close: closed ? closeFixture() : null }),
      }),
    ),
    http.post(url('/closes/create'), async ({ request }) => {
      const body = (await request.json()) as CloseCreateRequest
      bodies.push(body)
      closed = true
      return HttpResponse.json(
        { data: closeFixture({ mode: body.mode, note: body.note ?? null }) },
        { status: 201 },
      )
    }),
  )
  return bodies
}

describe('EveningReview', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    vi.useRealTimers()
    useToastStore.setState({ current: null })
    restoreBrowserGlobals()
  })

  it("shows today's figures, the open habits and the unfinished tasks", async () => {
    server.use(preview())
    await renderReview()
    expect(screen.getByText('2 س 15 د في 3 جلسات')).toBeVisible()
    expect(screen.getByText('عادة واحدة لم تُنجز بعد')).toBeVisible()
    expect(screen.getByText('مهمة واحدة عملت عليها ولم تنتهِ')).toBeVisible()
  })

  it('says so calmly on a day without sessions', async () => {
    server.use(preview())
    await renderReview({ sessions: [] })
    expect(screen.getByText('لم تُسجَّل جلسات اليوم بعد')).toBeVisible()
  })

  it('keeps the close disabled before Isha and asks nothing from the API', async () => {
    const asked = vi.fn()
    server.use(
      http.get(url('/closes/preview/:date'), () => {
        asked()
        return HttpResponse.json({ data: closePreviewFixture() })
      }),
    )
    await renderReview({ afterIsha: false })
    expect(screen.getByRole('button', { name: 'ختام اليوم' })).toBeDisabled()
    expect(screen.getByText('بعد العشاء')).toBeVisible()
    expect(asked).not.toHaveBeenCalled()
  })

  it('shows a skeleton while the close loads', async () => {
    server.use(
      http.get(url('/closes/preview/:date'), () => new Promise(() => {})),
    )
    await renderReview()
    expect(screen.getByRole('status', { name: 'جارٍ التنفيذ…' })).toBeVisible()
  })

  it('shows the catalogue message and retries a failed load', async () => {
    let fail = true
    server.use(
      http.get(url('/closes/preview/:date'), () =>
        fail
          ? HttpResponse.json(
              { module: 'closes', statusCodeKey: 'locked', message: 'locked' },
              { status: 409 },
            )
          : HttpResponse.json({ data: closePreviewFixture() }),
      ),
    )
    await renderReview()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'قُفل اليوم عند الفجر، فلا يتغيّر ختامه بعد الآن.',
    )
    fail = false
    await userEvent.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(
      await screen.findByRole('button', { name: 'ختام اليوم' }),
    ).toBeEnabled()
  })

  it('shows the grid with its legend and the streak named after its habit', async () => {
    server.use(preview())
    await renderReview()
    const dialog = await openDialog()
    expect(
      within(dialog).getByText('خانات اليوم: 5 من 48 فيها جلسات'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('كل خانة = 30 د')).toBeVisible()
    expect(within(dialog).getByText('العمل')).toBeVisible()
    expect(within(dialog).getByText('الدراسة')).toBeVisible()
    expect(within(dialog).getByText('أطول سلسلة · القرآن')).toBeVisible()
    expect(within(dialog).getByText('12 يومًا')).toBeVisible()
  })

  it('offers the check of an undone habit, the unfinished task and tomorrow', async () => {
    server.use(preview())
    await renderReview()
    const dialog = await openDialog()
    expect(
      within(dialog).getByRole('button', { name: 'تحقق رياضة' }),
    ).toBeVisible()
    expect(
      within(dialog).queryByRole('button', { name: 'تحقق القرآن' }),
    ).toBeNull()
    expect(within(dialog).getByText('كتابة صفحة الهبوط')).toBeVisible()
    expect(
      within(dialog).getByText(
        (_, node) =>
          node?.tagName === 'P' &&
          node.textContent ===
            'غدًا تبدأ بـ بعد الفجر 04:45 · العمل · مراجعة العقد',
      ),
    ).toBeVisible()
  })

  it('says so without habits or a streak', async () => {
    server.use(preview(closePreviewFixture({ streak: null })))
    await renderReview({ habits: [] })
    const dialog = await openDialog()
    expect(within(dialog).getByText('لا عادات بعد')).toBeVisible()
    expect(within(dialog).getByText('لا سلسلة بعد')).toBeVisible()
  })

  it('cancels without closing the day', async () => {
    server.use(preview())
    await renderReview()
    const dialog = await openDialog()
    await userEvent.click(within(dialog).getByRole('button', { name: 'إلغاء' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'ختام اليوم' })).toBeVisible()
  })

  it('says nothing is left hanging without unfinished tasks', async () => {
    server.use(
      preview(closePreviewFixture({ unfinishedTasks: [], tomorrow: null })),
    )
    await renderReview()
    const dialog = await openDialog()
    expect(within(dialog).getByText('لا شيء معلّق.')).toBeVisible()
    expect(within(dialog).queryByText(/غدًا تبدأ/)).toBeNull()
  })

  it('counts the note against 280 characters', async () => {
    server.use(preview())
    await renderReview()
    const dialog = await openDialog()
    await userEvent.type(
      within(dialog).getByLabelText('سطر لنفسك (اختياري)'),
      'يوم هادئ',
    )
    expect(within(dialog).getByText('8 / 280')).toBeVisible()
  })

  it('closes quietly with the note, toasts with Undo, and the card turns closed', async () => {
    const bodies = mockCreate()
    const undone = vi.fn()
    server.use(
      http.post(url('/closes/undo/:id'), ({ params }) => {
        undone(params.id)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderReview()
    const dialog = await openDialog()
    await userEvent.type(
      within(dialog).getByLabelText('سطر لنفسك (اختياري)'),
      'يوم هادئ',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'ختام اليوم' }),
    )
    expect(bodies).toEqual([
      { date: '2026-06-18', mode: 'quiet', note: 'يوم هادئ' },
    ])
    expect(await screen.findByText('خُتم اليوم بهدوء')).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(await screen.findByText('خُتم اليوم')).toBeVisible()
    await userEvent.click(screen.getAllByRole('button', { name: 'تراجع' })[0]!)
    await waitFor(() => expect(undone).toHaveBeenCalledWith(CLOSE_ID))
  })

  it('offers Undo on a closed day until the next Fajr', async () => {
    server.use(preview(closePreviewFixture({ close: closeFixture() })))
    // 04:14 on the server clock, a minute before Fajr.
    await renderReview({ now: Date.parse('2026-06-19T04:14:00+01:00') })
    expect(await screen.findByText('خُتم اليوم')).toBeVisible()
    expect(screen.getByRole('button', { name: 'تراجع' })).toBeEnabled()
  })

  it('no longer offers Undo once the next Fajr has passed', async () => {
    server.use(preview(closePreviewFixture({ close: closeFixture() })))
    await renderReview({ now: Date.parse('2026-06-19T04:16:00+01:00') })
    expect(await screen.findByText('خُتم اليوم')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'تراجع' })).toBeNull()
    expect(screen.getByText('قُفل اليوم عند الفجر.')).toBeVisible()
  })
})

describe('EveningReview share', () => {
  useFetchAdapter()
  const stubbed: string[] = []
  /** Own properties on the real navigator shadow its getters; removing them restores jsdom's. */
  const stubNavigator = (values: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(values)) {
      Object.defineProperty(navigator, key, { value, configurable: true })
      stubbed.push(key)
    }
  }
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    for (const key of stubbed.splice(0)) {
      Reflect.deleteProperty(navigator, key)
    }
    useToastStore.setState({ current: null })
    restoreBrowserGlobals()
  })

  /** Closes and shares, then answers the share request with `answers` in turn (the last one repeats). */
  async function openShare(...answers: (() => Response | Promise<Response>)[]) {
    mockCreate()
    const formats: string[] = []
    server.use(
      http.post(url('/closes/share/:id'), async ({ request }) => {
        formats.push(((await request.json()) as { format: string }).format)
        return (answers[formats.length - 1] ?? answers.at(-1)!)()
      }),
      http.get(PNG_URL, () =>
        HttpResponse.arrayBuffer(new Uint8Array([137, 80, 78, 71]).buffer, {
          headers: { 'Content-Type': 'image/png' },
        }),
      ),
    )
    await renderReview()
    const dialog = await openDialog()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'الختام والمشاركة' }),
    )
    return {
      dialog: await screen.findByRole('dialog', { name: /شارك ختام اليوم/ }),
      formats,
    }
  }

  const ready = () =>
    HttpResponse.json({
      data: {
        status: 'ready',
        url: PNG_URL,
        expiresAt: '2026-06-18T21:15:00.000Z',
      },
    })

  it('previews the figures the image prints', async () => {
    const { dialog } = await openShare(ready)
    const card = within(dialog).getByRole('figure', { name: 'معاينة البطاقة' })
    for (const text of [
      '2:15',
      '3',
      '12 يوم',
      'أطول سلسلة · القرآن',
      '86%',
      'ساعات التركيز',
    ]) {
      expect(within(card).getByText(text)).toBeVisible()
    }
  })

  it('switches between story and post', async () => {
    const { dialog } = await openShare(ready)
    const card = () =>
      within(dialog).getByRole('figure', { name: 'معاينة البطاقة' })
    expect(card()).toHaveClass('aspect-[9/16]')
    await userEvent.click(
      within(dialog).getByRole('radio', { name: 'منشور · 3:4' }),
    )
    expect(card()).toHaveClass('aspect-[3/4]')
  })

  it('shows the progress while the image renders', async () => {
    const { dialog } = await openShare(() => new Promise<Response>(() => {}))
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'تجهيز الصورة' }),
    )
    expect(within(dialog).getByText('جارٍ تجهيز الصورة…')).toBeVisible()
  })

  it('polls a pending render, then offers Save and Copy without file sharing', async () => {
    const { dialog, formats } = await openShare(
      () => HttpResponse.json({ data: { status: 'pending' } }),
      ready,
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'تجهيز الصورة' }),
    )
    expect(
      await within(dialog).findByRole('button', { name: 'حفظ' }),
    ).toBeVisible()
    expect(
      within(dialog).getByRole('button', { name: 'نسخ الرابط' }),
    ).toBeVisible()
    expect(within(dialog).queryByRole('button', { name: 'مشاركة' })).toBeNull()
    expect(within(dialog).getByText('الرابط صالح 15 دقيقة.')).toBeVisible()
    expect(formats).toEqual(['story', 'story'])
  })

  it('offers Share when the browser can share the file', async () => {
    const share = vi.fn(() => Promise.resolve())
    stubNavigator({ canShare: () => true, share })
    const { dialog } = await openShare(ready)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'تجهيز الصورة' }),
    )
    await userEvent.click(
      await within(dialog).findByRole('button', { name: 'مشاركة' }),
    )
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ files: [expect.any(File)] }),
    )
  })

  it('copies the link and says so', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubNavigator({ clipboard: { writeText } })
    const { dialog } = await openShare(ready)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'تجهيز الصورة' }),
    )
    await userEvent.click(
      await within(dialog).findByRole('button', { name: 'نسخ الرابط' }),
    )
    expect(writeText).toHaveBeenCalledWith(PNG_URL)
    await waitFor(() =>
      expect(useToastStore.getState().current?.message).toBe('نُسخ الرابط'),
    )
  })

  it('shows the failure with a retry that asks again', async () => {
    const { dialog, formats } = await openShare(
      () =>
        HttpResponse.json(
          { module: 'render', statusCodeKey: 'failed', message: 'failed' },
          { status: 503 },
        ),
      ready,
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'تجهيز الصورة' }),
    )
    expect(await within(dialog).findByText('تعذّر تجهيز الصورة')).toBeVisible()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(
      await within(dialog).findByRole('button', { name: 'حفظ' }),
    ).toBeVisible()
    expect(formats).toHaveLength(2)
  })
})
