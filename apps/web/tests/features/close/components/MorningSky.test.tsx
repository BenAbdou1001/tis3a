import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { CloseCreateRequest } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MorningSky } from '@/features/close'
import type { MorningDay } from '@/features/close'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { gsap } from '@/shared/lib/motion'
import { useToastStore } from '@/shared/stores/toast-store'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { WORK_ID } from '../../../mocks/fixtures/areas'
import {
  closeFixture,
  closePreviewFixture,
} from '../../../mocks/fixtures/closes'
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

const day = (overrides: Partial<MorningDay> = {}): MorningDay => ({
  date: '2026-06-19',
  name: 'سارة',
  minute: 9 * 60,
  prayers: [
    { name: 'fajr', minute: 255 },
    { name: 'dhuhr', minute: 785 },
    { name: 'asr', minute: 1010 },
    { name: 'maghrib', minute: 1211 },
    { name: 'isha', minute: 1305 },
  ],
  plan: [{ block: 'after_fajr', areaId: WORK_ID, start: 285, minutes: 90 }],
  areas: [{ id: WORK_ID, name: 'العمل', swatch: 'violet' }],
  kind: 'day',
  daysLeft: 3,
  ...overrides,
})

const preview = (overrides: Parameters<typeof closePreviewFixture>[0] = {}) =>
  http.get(url('/closes/preview/:date'), ({ params }) =>
    HttpResponse.json({
      data: closePreviewFixture({ date: String(params.date), ...overrides }),
    }),
  )

const says = (name: string) => screen.findByRole('heading', { name })
const press = async (name: string) =>
  userEvent.click(await screen.findByRole('button', { name }))

describe('MorningSky', () => {
  useFetchAdapter()
  const onEnd = vi.fn()

  beforeEach(() => {
    stubBrowserGlobals()
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
    gsap.globalTimeline.timeScale(4)
    onEnd.mockClear()
  })
  afterEach(() => {
    gsap.globalTimeline.timeScale(1)
    window.sessionStorage.clear()
    useToastStore.setState({ current: null })
    restoreBrowserGlobals()
  })

  const renderSky = (overrides?: Partial<MorningDay>) =>
    renderWithRouter(
      <>
        <MorningSky
          day={day(overrides)}
          habitCheck={(habit, date) => (
            <button type="button">{`تحقق ${habit.name} ${date}`}</button>
          )}
          onEnd={onEnd}
        />
        <AppToaster />
      </>,
    )

  it('shows yesterday with its line, then today, and ends by itself', async () => {
    server.use(preview({ close: closeFixture({ note: 'بداية هادئة' }) }))
    await renderSky()
    expect(await says('أمس، الخميس')).toBeVisible()
    expect(screen.getByText('2 س 15 د')).toBeVisible()
    expect(screen.getByText('«بداية هادئة»')).toBeVisible()
    expect(await says('صباح الخير يا سارة')).toHaveFocus()
    expect(screen.getByText('هذا يومك، كما خططت له.')).toBeVisible()
    await waitFor(() => expect(onEnd).toHaveBeenCalledWith(false))
  })

  it('closes yesterday when it was left open, with an undo', async () => {
    const bodies: CloseCreateRequest[] = []
    server.use(
      preview({
        habits: [
          habitFixture({ id: 'sport', name: 'رياضة', status: 'missed' }),
        ],
      }),
      http.post(url('/closes/create'), async ({ request }) => {
        const body = (await request.json()) as CloseCreateRequest
        bodies.push(body)
        return HttpResponse.json(
          { data: closeFixture({ note: body.note ?? null }) },
          { status: 201 },
        )
      }),
    )
    await renderSky()
    expect(await screen.findByText('يومك ما زال مفتوحًا')).toBeVisible()
    await press('اختمه وابدأ يومك')
    expect(
      await screen.findByRole('button', { name: 'تحقق رياضة 2026-06-18' }),
    ).toBeVisible()
    await press('بداية هادئة')
    await press('اختم الأمس')
    expect(await says('خُتم الأمس')).toBeVisible()
    expect(bodies).toMatchObject([{ date: '2026-06-18', note: 'بداية هادئة' }])
    await waitFor(() => expect(onEnd).toHaveBeenCalledWith(false))
    // The toast of an older test may still leave the screen.
    await waitFor(() =>
      expect(useToastStore.getState().current).toMatchObject({
        message: 'خُتم الأمس',
        action: { label: 'تراجع' },
      }),
    )
  })

  it('goes on when yesterday is left open, and its guide stays away', async () => {
    server.use(preview())
    await renderSky()
    await press('ليس الآن')
    expect(await says('صباح الخير يا سارة')).toBeVisible()
    await press('تخطَّ العرض')
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(false)
    expect(
      window.sessionStorage.getItem('close-guide-later:2026-06-18'),
    ).not.toBeNull()
  })

  it('asks before Escape drops a line', async () => {
    server.use(preview())
    await renderSky()
    await press('اختمه وابدأ يومك')
    await press('أول خطوة')
    await userEvent.keyboard('{Escape}')
    expect(await screen.findByRole('alertdialog')).toBeVisible()
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('never blames an empty yesterday', async () => {
    server.use(preview({ sessions: [], sessionCount: 0, minutes: 0 }))
    await renderSky({ minute: 14 * 60 })
    expect(await says('أهلًا يا سارة')).toBeVisible()
    expect(screen.getByText('يوم جديد، وخطتك كما تركتها.')).toBeVisible()
    await waitFor(() => expect(onEnd).toHaveBeenCalledWith(true))
  })

  it('welcomes back with the days left, even when yesterday cannot be read', async () => {
    server.use(
      http.get(url('/closes/preview/:date'), () =>
        HttpResponse.json(errorFixture('closes', 'unknown'), { status: 500 }),
      ),
    )
    await renderSky({ kind: 'back' })
    expect(await says('أهلًا بعودتك يا سارة')).toBeVisible()
    expect(screen.getByText('بقيت من أسبوعك 3 أيام، وهي لك.')).toBeVisible()
  })

  it('says when the week begins', async () => {
    server.use(preview({ sessions: [], sessionCount: 0, minutes: 0 }))
    await renderSky({ kind: 'week' })
    expect(await screen.findByText('اليوم يبدأ أسبوعك.')).toBeVisible()
  })
})
