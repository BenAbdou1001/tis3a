import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RebalanceSheet } from '@/features/plans'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { planFixture } from '../../../mocks/fixtures/plans'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const props = {
  weekStart: '2026-12-14',
  lastDay: '2026-12-20',
  sessionsCount: 9,
  minutesLeft: 480,
  targetMinutes: 1140,
  areas: [
    { id: WORK_ID, name: 'العمل', swatch: 'violet' as const, points: 6 },
    { id: STUDY_ID, name: 'الدراسة', swatch: 'slate' as const, points: 3 },
  ],
}

const stepper = (area: string) =>
  within(screen.getByRole('group', { name: `نقاط ${area}` }))

describe('RebalanceSheet', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('summarises the week and disables Apply while the points are unchanged', async () => {
    await renderWithRouter(<RebalanceSheet {...props} onClose={vi.fn()} />)
    expect(
      screen.getByText('سجّلت 9 جلسات · بقي 8 س · يُطبَّق من اليوم حتى الأحد'),
    ).toBeVisible()
    expect(screen.getByText(/كانت 6/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'تطبيق التوازن' })).toBeDisabled()
  })

  it('enables Apply only at 9 points and when changed', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<RebalanceSheet {...props} onClose={vi.fn()} />)
    const apply = screen.getByRole('button', { name: 'تطبيق التوازن' })
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    expect(screen.getByText('8 / 9')).toBeVisible()
    expect(apply).toBeDisabled()
    await user.click(stepper('الدراسة').getByRole('button', { name: 'زيادة' }))
    expect(apply).toBeEnabled()
  })

  it('applies from today, toasts and refreshes Today and the week', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    let body: unknown
    server.use(
      http.post(
        `${apiUrl}/v1/plans/rebalance/2026-12-14`,
        async ({ request }) => {
          body = await request.json()
          return HttpResponse.json({ data: planFixture() })
        },
      ),
    )
    const { queryClient } = await renderWithRouter(
      <>
        <RebalanceSheet {...props} onClose={onClose} />
        <AppToaster />
      </>,
    )
    queryClient.setQueryData(['today'], {})
    queryClient.setQueryData(['weeks', 'get', '2026-12-14'], {})
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    await user.click(stepper('الدراسة').getByRole('button', { name: 'زيادة' }))
    await user.click(screen.getByRole('button', { name: 'تطبيق التوازن' }))
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(body).toEqual({
      points: [
        { areaId: WORK_ID, points: 5 },
        { areaId: STUDY_ID, points: 4 },
      ],
    })
    expect((await screen.findAllByText('أُعيد التوازن'))[0]).toBeVisible()
    // Today's recommendation reads the new points on its next load.
    expect(queryClient.getQueryState(['today'])?.isInvalidated).toBe(true)
    expect(
      queryClient.getQueryState(['weeks', 'get', '2026-12-14'])?.isInvalidated,
    ).toBe(true)
  })

  it('shows the catalogue message when the server refuses', async () => {
    const user = userEvent.setup()
    server.use(
      http.post(`${apiUrl}/v1/plans/rebalance/2026-12-14`, () =>
        HttpResponse.json(errorFixture('plans', 'weekOver'), { status: 422 }),
      ),
    )
    await renderWithRouter(<RebalanceSheet {...props} onClose={vi.fn()} />)
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    await user.click(stepper('الدراسة').getByRole('button', { name: 'زيادة' }))
    await user.click(screen.getByRole('button', { name: 'تطبيق التوازن' }))
    expect(
      await screen.findByText(
        'انتهى هذا الأسبوع. خطّط للأسبوع الحالي أو القادم.',
      ),
    ).toBeVisible()
  })

  it('asks before discarding changed points', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    await renderWithRouter(<RebalanceSheet {...props} onClose={onClose} />)
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    await user.click(screen.getByRole('button', { name: 'إلغاء' }))
    expect(screen.getByText('تجاهل التغييرات؟')).toBeVisible()
    expect(onClose).not.toHaveBeenCalled()
  })
})
