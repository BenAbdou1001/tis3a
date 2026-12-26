import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DaypartsUpdateRequest, TodayDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TodayPage } from '@/features/today'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { timerFixture, todayFixture } from '../../../mocks/fixtures/today'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

/** An API that keeps the divisions, as the real one does. */
function mockApi(overrides: Partial<TodayDto> = {}) {
  const saves: { block: string; parts: DaypartsUpdateRequest['parts'] }[] = []
  const starts: unknown[] = []
  let divided: Record<string, TodayDto['blocks'][number]['division']> = {}
  server.use(
    http.get(url('/me'), () => HttpResponse.json({ data: meFixture() })),
    http.get(url('/plans/get/:week'), () => HttpResponse.json({ data: null })),
    http.get(url('/areas/list'), () =>
      HttpResponse.json({ data: areasFixture() }),
    ),
    http.get(url('/tasks/list'), () => HttpResponse.json({ data: [] })),
    http.get(url('/today'), () => {
      const today = todayFixture(overrides)
      return HttpResponse.json({
        data: {
          ...today,
          blocks: today.blocks.map((b) => ({
            ...b,
            division: divided[b.name] ?? b.division,
          })),
        },
      })
    }),
    http.put(url('/dayparts/update/:block'), async ({ params, request }) => {
      const block = String(params.block)
      const { parts } = (await request.json()) as DaypartsUpdateRequest
      saves.push({ block, parts })
      const start = todayFixture().blocks.find((b) => b.name === block)!.start
      divided[block] = { start, parts }
      return HttpResponse.json({ data: { block, start, parts } })
    }),
    http.delete(url('/dayparts/delete/:block'), () => {
      divided = {}
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(url('/sessions/timer/start'), async ({ request }) => {
      starts.push(await request.json())
      return HttpResponse.json({ data: timerFixture() })
    }),
  )
  return { saves, starts }
}

describe('PeriodPanel', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    // 18 June 2026, 14:20 in Algiers (UTC+1), inside after_dhuhr.
    vi.useFakeTimers({
      toFake: ['Date'],
      now: new Date('2026-06-18T14:20:00+01:00'),
    })
  })
  afterEach(() => {
    vi.useRealTimers()
    restoreBrowserGlobals()
  })

  const row = (block: string) =>
    screen.findByRole('button', { name: new RegExp(`^${block}،`) })
  const open = async (block: string, overrides?: Partial<TodayDto>) => {
    const user = userEvent.setup()
    const api = mockApi(overrides)
    await renderWithRouter(
      <TodayPage
        logWork={() => null}
        session={() => null}
        finishQuestion={null}
        notes={() => null}
        habits={() => null}
        evening={() => null}
        morning={() => null}
        weekShare={() => null}
      />,
    )
    await user.click(await row(block))
    const panel = within(await screen.findByRole('dialog', { name: block }))
    return { user, panel, ...api }
  }

  it('divides a block ahead between areas and rest, and shows it in the day', async () => {
    const { user, panel, saves } = await open('بعد العصر')
    expect(panel.getByText('من 17:20 إلى 19:11')).toBeVisible()
    expect(panel.getByText('كل الفترة')).toBeVisible()
    expect(panel.queryByRole('button', { name: /^ابدأ/ })).toBeNull()

    // 1 h 51 of Work: the new area takes half, in quarters of an hour.
    await user.click(panel.getByRole('button', { name: 'الدراسة' }))
    await waitFor(() =>
      expect(saves.at(-1)).toEqual({
        block: 'after_asr',
        parts: [
          { areaId: WORK_ID, minutes: 66 },
          { areaId: STUDY_ID, minutes: 45 },
        ],
      }),
    )
    await user.click(panel.getByRole('button', { name: 'إنقاص مدة العمل' }))
    expect(await panel.findByText('وقت متاح')).toBeVisible()
    await user.click(panel.getByRole('button', { name: 'إزالة الدراسة' }))
    await user.click(await panel.findByRole('button', { name: 'راحة' }))
    await waitFor(() =>
      expect(saves.at(-1)?.parts).toEqual([
        { areaId: WORK_ID, minutes: 60 },
        { areaId: null, minutes: 51 },
      ]),
    )
    await user.click(panel.getByRole('button', { name: 'إغلاق' }))
    expect(await row('بعد العصر')).toHaveAccessibleName(
      'بعد العصر، العمل 1 س، راحة 51 د',
    )
  })

  it('goes back to the suggestion', async () => {
    const { user, panel } = await open('بعد العصر')
    expect(panel.queryByRole('button', { name: 'رجوع إلى المقترح' })).toBeNull()
    await user.click(panel.getByRole('button', { name: 'إزالة العمل' }))
    await user.click(
      await panel.findByRole('button', { name: 'رجوع إلى المقترح' }),
    )
    expect(await panel.findByText('كل الفترة')).toBeVisible()
    expect(panel.queryByRole('button', { name: 'رجوع إلى المقترح' })).toBeNull()
  })

  it('gives a rest block to an area, for today', async () => {
    const { user, panel, saves } = await open('قبل المغرب')
    await user.click(panel.getByRole('button', { name: 'إزالة راحة' }))
    await user.click(await panel.findByRole('button', { name: 'العمل' }))
    await waitFor(() =>
      expect(saves.at(-1)).toEqual({
        block: 'before_maghrib',
        parts: [{ areaId: WORK_ID, minutes: 60 }],
      }),
    )
  })

  it('starts the area of the running block, with the length chosen on the timer', async () => {
    const { user, panel, starts } = await open('بعد الظهر')
    expect(panel.getByText('بقي 1 س 30 د، حتى 15:50')).toBeVisible()
    await user.click(panel.getByRole('button', { name: 'ابدأ العمل الآن' }))
    await waitFor(() =>
      expect(starts).toEqual([{ areaId: WORK_ID, targetMinutes: 60 }]),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('offers nothing to start while the part holding now is rest', async () => {
    const { panel } = await open('بعد الظهر', {
      blocks: todayFixture().blocks.map((b) =>
        b.name === 'after_dhuhr'
          ? {
              ...b,
              division: {
                start: '14:00',
                parts: [{ areaId: null, minutes: 60 }],
              },
            }
          : b,
      ),
    })
    expect(panel.queryByRole('button', { name: /^ابدأ/ })).toBeNull()
    expect(panel.getByText('50 د')).toBeVisible()
  })

  it('says so and shows what is saved when a change is refused', async () => {
    const { user, panel } = await open('بعد العصر')
    const refused = vi.fn()
    server.use(
      // Today cannot be read again either: the panel must still show what is saved.
      http.get(url('/today'), () => HttpResponse.error()),
      http.put(url('/dayparts/update/:block'), () => {
        refused()
        return HttpResponse.json(
          {
            statusCode: 52801,
            statusCodeKey: 'over',
            module: 'dayparts',
            message: 'x',
          },
          { status: 422 },
        )
      }),
    )
    await user.click(panel.getByRole('button', { name: 'الدراسة' }))
    await waitFor(() => expect(refused).toHaveBeenCalledOnce())
    await waitFor(() =>
      expect(
        panel.queryByRole('button', { name: 'رجوع إلى المقترح' }),
      ).toBeNull(),
    )
    expect(panel.getByText('كل الفترة')).toBeVisible()
  })
})
