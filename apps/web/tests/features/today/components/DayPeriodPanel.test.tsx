import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DayPeriodPanel, StartFocus } from '@/features/today'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { timerFixture } from '../../../mocks/fixtures/today'
import { weekBlockFixture, weekDtoFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

describe('DayPeriodPanel', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('divides a coming day by its date, in the cached week too', async () => {
    const user = userEvent.setup()
    let body: unknown
    server.use(
      http.put(url('/dayparts/update/:block'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({
          data: { block: 'after_dhuhr', start: '13:00', parts: [] },
        })
      }),
    )
    const { queryClient } = await renderWithRouter(
      <DayPeriodPanel
        date="2026-12-18"
        name="after_dhuhr"
        block={{
          name: 'after_dhuhr',
          start: 780,
          end: 900,
          type: 'focus',
          areaId: WORK_ID,
          plannedMinutes: 120,
          division: null,
        }}
        minute={0}
        areas={areasFixture()}
        sessions={[]}
        onSession={vi.fn()}
      />,
    )
    const week = weekDtoFixture()
    const key = ['weeks', 'get', week.weekStart]
    queryClient.setQueryData(key, {
      ...week,
      days: week.days.map((day) => ({ ...day, blocks: [weekBlockFixture()] })),
    })
    expect(
      screen.getByRole('heading', { name: 'الجمعة، بعد الظهر' }),
    ).toBeVisible()
    // No work can be logged on a day to come.
    expect(screen.queryByRole('button', { name: /جلسة|عمل نسيته/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: /الدراسة/ }))
    await waitFor(() =>
      expect(body).toMatchObject({
        date: '2026-12-18',
        parts: expect.arrayContaining([
          expect.objectContaining({ areaId: STUDY_ID }),
        ]),
      }),
    )
    const days = queryClient.getQueryData<typeof week>(key)!.days
    expect(
      days.filter(({ blocks }) => blocks[0]!.division).map(({ date }) => date),
    ).toEqual(['2026-12-18'])
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
  })
})

describe('StartFocus', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  const mockStart = () => {
    const starts: unknown[] = []
    server.use(
      http.post(url('/sessions/timer/start'), async ({ request }) => {
        starts.push(await request.json())
        return HttpResponse.json({ data: timerFixture() })
      }),
    )
    return starts
  }

  it('starts the area in view at once', async () => {
    const user = userEvent.setup()
    const starts = mockStart()
    await renderWithRouter(
      <StartFocus
        areas={areasFixture()}
        areaId={WORK_ID}
        runningAreaId={null}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'ابدأ العمل' }))
    await waitFor(() =>
      expect(starts).toEqual([
        expect.objectContaining({ areaId: WORK_ID, targetMinutes: 60 }),
      ]),
    )
  })

  it('never chooses the area itself: it asks', async () => {
    const user = userEvent.setup()
    const starts = mockStart()
    await renderWithRouter(
      <StartFocus areas={areasFixture()} areaId={null} runningAreaId={null} />,
    )
    await user.click(screen.getByRole('button', { name: 'ابدأ' }))
    expect(starts).toEqual([])
    await user.click(await screen.findByRole('menuitem', { name: 'الدراسة' }))
    await waitFor(() =>
      expect(starts).toEqual([expect.objectContaining({ areaId: STUDY_ID })]),
    )
  })

  it('says the timer runs, but another area can still be started', async () => {
    const view = await renderWithRouter(
      <StartFocus
        areas={areasFixture()}
        areaId={null}
        runningAreaId={WORK_ID}
      />,
    )
    expect(screen.getByText('المؤقّت يعمل الآن')).toBeVisible()
    view.unmount()
    await renderWithRouter(
      <StartFocus
        areas={areasFixture()}
        areaId={STUDY_ID}
        runningAreaId={WORK_ID}
      />,
    )
    expect(screen.getByRole('button', { name: 'ابدأ الدراسة' })).toBeEnabled()
  })
})
