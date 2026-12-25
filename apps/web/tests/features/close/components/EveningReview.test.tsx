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
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`
const PNG_URL = `${apiUrl}/v1/share/token.png`

const day = (overrides: Partial<CloseDay> = {}): CloseDay => ({
  date: '2026-06-18',
  afterMaghrib: true,
  afterIsha: true,
  sessions: [{ minutes: 60 }, { minutes: 45 }, { minutes: 30 }],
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
  ...overrides,
})

const stubMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduced && query.includes('reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))

/** The browser stubs with less motion asked for, so the sky stands at its end. */
const stubStillBrowser = () => {
  stubBrowserGlobals()
  stubMotion(true)
}

async function renderReview(overrides: Partial<CloseDay> = {}) {
  return renderWithRouter(
    <>
      <EveningReview
        day={day(overrides)}
        habitCheck={(habit, date) => (
          <button type="button">
            {`تحقق ${habit.name} ${date ?? 'اليوم'}`}
          </button>
        )}
      />
      <AppToaster />
    </>,
  )
}

const preview = (data = closePreviewFixture()) =>
  http.get(url('/closes/preview/:date'), () => HttpResponse.json({ data }))

/** The sky with its film over: jsdom asks for less motion here. */
async function openSky(name = 'ختام اليوم') {
  await userEvent.click(await screen.findByRole('button', { name }))
  return screen.findByRole('dialog', { name: 'ختام اليوم' })
}

const undone = () => [
  ...closePreviewFixture().habits,
  habitFixture({ id: 'sport', name: 'رياضة', status: 'missed' }),
]

/** Answers the create with a close (its note echoed) and the next preview as closed. */
function mockCreate() {
  const bodies: CloseCreateRequest[] = []
  let closed = false
  server.use(
    http.get(url('/closes/preview/:date'), ({ params }) =>
      HttpResponse.json({
        data: closePreviewFixture({
          date: String(params.date),
          habits: undone(),
          close: closed ? closeFixture() : null,
        }),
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
  beforeEach(stubStillBrowser)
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

  it('says when the close opens between Maghrib and Isha', async () => {
    server.use(preview(closePreviewFixture({ sessionCount: 0 })))
    await renderReview({ afterIsha: false })
    expect(screen.getByText('يفتح ختام اليوم بعد العشاء.')).toBeVisible()
    expect(screen.queryByRole('button')).toBeNull()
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
      'قُفل هذا اليوم عند عشاء اليوم التالي، فلا يتغيّر ختامه بعد الآن.',
    )
    fail = false
    await userEvent.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(
      await screen.findByRole('button', { name: 'ختام اليوم' }),
    ).toBeEnabled()
  })

  it('replays the day, and lets it be skipped', async () => {
    stubMotion(false)
    server.use(preview())
    await renderReview()
    const sky = await openSky()
    expect(within(sky).queryByRole('textbox')).toBeNull()
    await userEvent.click(
      within(sky).getByRole('button', { name: 'تخطَّ العرض' }),
    )
    expect(
      await within(sky).findByRole('heading', { name: 'أتممت يومك' }),
    ).toHaveFocus()
    expect(within(sky).getByText('2 س 15 د')).toBeVisible()
  })

  it('names the areas of the day with their time, and only the undone habits', async () => {
    server.use(preview(closePreviewFixture({ habits: undone() })))
    await renderReview()
    const sky = await openSky()
    const items = within(sky).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'العمل1 س 30 د',
      'الدراسة45 د',
      'تحقق رياضة اليومرياضة',
    ])
  })

  it('stays calm on a day without sessions, and asks nothing when every habit is done', async () => {
    server.use(
      preview(
        closePreviewFixture({ sessions: [], sessionCount: 0, minutes: 0 }),
      ),
    )
    await renderReview({ sessions: [] })
    const sky = await openSky()
    expect(within(sky).getByText('يوم بلا جلسات، ولا بأس.')).toBeVisible()
    expect(within(sky).queryByText('هل أنجزت هذه اليوم؟')).toBeNull()
  })

  it('leaves the day open with "later"', async () => {
    server.use(preview())
    await renderReview()
    const sky = await openSky()
    await userEvent.click(within(sky).getByRole('button', { name: 'لاحقًا' }))
    expect(screen.queryByRole('dialog', { hidden: false })).toBeNull()
    expect(screen.getByRole('button', { name: 'ختام اليوم' })).toBeVisible()
  })

  it('closes with the line, becomes the card, then toasts with Undo', async () => {
    const bodies = mockCreate()
    const undo = vi.fn()
    server.use(
      http.post(url('/closes/undo/:id'), ({ params }) => {
        undo(params.id)
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderReview()
    const sky = await openSky()
    await userEvent.type(within(sky).getByRole('textbox'), 'يوم هادئ')
    await userEvent.click(
      within(sky).getByRole('button', { name: 'اختم اليوم' }),
    )
    expect(
      await within(sky).findByRole('heading', { name: 'يومك صار بطاقة' }),
    ).toHaveFocus()
    expect(bodies).toEqual([
      { date: '2026-06-18', mode: 'share', note: 'يوم هادئ' },
    ])
    expect(
      within(sky).getByText(
        (_, node) =>
          node?.tagName === 'P' &&
          node.textContent ===
            'غدًا تبدأ بـ بعد الفجر 04:45 · العمل · مراجعة العقد',
      ),
    ).toBeVisible()
    await userEvent.click(
      within(sky).getByRole('button', { name: 'أبقها لنفسك' }),
    )
    // The test router mounts a toaster too.
    expect((await screen.findAllByText('خُتم اليوم بهدوء'))[0]).toBeVisible()
    expect(await screen.findByText('خُتم اليوم')).toBeVisible()
    await userEvent.click(screen.getAllByRole('button', { name: 'تراجع' })[0]!)
    await waitFor(() => expect(undo).toHaveBeenCalledWith(CLOSE_ID))
  })

  it('keeps the sky open with the message when the close fails', async () => {
    server.use(
      preview(),
      http.post(url('/closes/create'), () =>
        HttpResponse.json(
          { module: 'closes', statusCodeKey: 'locked', message: 'locked' },
          { status: 409 },
        ),
      ),
    )
    await renderReview()
    const sky = await openSky()
    await userEvent.click(
      within(sky).getByRole('button', { name: 'اختم اليوم' }),
    )
    expect(await within(sky).findByRole('alert')).toHaveTextContent('قُفل')
  })

  it('shares the card of a day already closed', async () => {
    server.use(preview(closePreviewFixture({ close: closeFixture() })))
    await renderReview()
    await userEvent.click(await screen.findByRole('button', { name: 'مشاركة' }))
    expect(
      await screen.findByRole('dialog', { name: /شارك ختام اليوم/ }),
    ).toBeVisible()
  })
})

describe('EveningReview, yesterday left open', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubStillBrowser()
    sessionStorage.clear()
  })
  afterEach(() => {
    useToastStore.setState({ current: null })
    restoreBrowserGlobals()
  })
  const morning = { afterMaghrib: false, afterIsha: false }

  it('is offered until Isha, and closed with its own habits', async () => {
    const bodies = mockCreate()
    await renderReview(morning)
    expect(
      await screen.findByRole('heading', { name: 'أمس لم يُختم بعد' }),
    ).toBeVisible()
    const sky = await openSky('اختم الأمس')
    expect(
      within(sky).getByRole('heading', { name: 'هذا ما صنعته أمس' }),
    ).toBeVisible()
    expect(
      within(sky).getByRole('button', { name: 'تحقق رياضة 2026-06-17' }),
    ).toBeVisible()
    await userEvent.click(
      within(sky).getByRole('button', { name: 'اختم الأمس' }),
    )
    await userEvent.click(
      await within(sky).findByRole('button', { name: 'أبقها لنفسك' }),
    )
    expect(bodies[0]?.date).toBe('2026-06-17')
    expect((await screen.findAllByText('خُتم الأمس'))[0]).toBeVisible()
    expect(screen.queryByText('أمس لم يُختم بعد')).toBeNull()
  })

  it('leaves for good once the user says so', async () => {
    server.use(preview())
    const { unmount } = await renderReview(morning)
    await userEvent.click(await screen.findByRole('button', { name: 'اتركه' }))
    expect(screen.queryByText('أمس لم يُختم بعد')).toBeNull()
    unmount()
    await renderReview(morning)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByText('أمس لم يُختم بعد')).toBeNull()
  })

  it.each([
    ['closed already', { close: closeFixture() }],
    ['a day without sessions', { sessions: [], sessionCount: 0 }],
  ])('is not offered: %s', async (_name, overrides) => {
    const asked = vi.fn()
    server.use(
      http.get(url('/closes/preview/:date'), () => {
        asked()
        return HttpResponse.json({ data: closePreviewFixture(overrides) })
      }),
    )
    await renderReview(morning)
    await waitFor(() => expect(asked).toHaveBeenCalled())
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(screen.queryByText('أمس لم يُختم بعد')).toBeNull()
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
  beforeEach(stubStillBrowser)
  afterEach(() => {
    for (const key of stubbed.splice(0)) {
      Reflect.deleteProperty(navigator, key)
    }
    useToastStore.setState({ current: null })
    restoreBrowserGlobals()
  })

  /** Closes, then answers the share request with `answers` in turn (the last one repeats). */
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
    const dialog = await openSky()
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'اختم اليوم' }),
    )
    await within(dialog).findByRole('figure')
    return { dialog, formats }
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
