import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RebalancePanel } from '@/features/plans'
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

const HEALTH_ID = '1b2c3d4e-5f60-4a71-8b92-c3d4e5f60718'

const props = {
  weekStart: '2026-12-14',
  lastDay: '2026-12-20',
  targetMinutes: 1140,
  areas: [
    {
      id: WORK_ID,
      name: 'العمل',
      swatch: 'violet' as const,
      points: 6,
      loggedMinutes: 300,
      inPlan: true,
    },
    {
      id: STUDY_ID,
      name: 'الدراسة',
      swatch: 'slate' as const,
      points: 3,
      loggedMinutes: 0,
      inPlan: true,
    },
    {
      id: HEALTH_ID,
      name: 'الصحة',
      swatch: 'forest' as const,
      points: 0,
      loggedMinutes: 0,
      inPlan: false,
    },
  ],
  onNewArea: vi.fn(),
}

const stepper = (area: string) =>
  within(screen.getByRole('group', { name: `نقاط ${area}` }))

describe('RebalancePanel', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('starts at its title with the points as they are, and nothing to apply', async () => {
    await renderWithRouter(<RebalancePanel {...props} onClose={vi.fn()} />)
    expect(
      screen.getByRole('heading', { name: 'إعادة توازن الأسبوع' }),
    ).toHaveFocus()
    expect(screen.getByText(/وينتهي يوم الأحد/)).toBeVisible()
    expect(screen.getByRole('img', { name: 'وُزّعت 9 من 9 نقاط' })).toBeVisible()
    expect(screen.getByText('سجّلت 5 س')).toBeVisible()
    expect(screen.getByText('لم تبدأ بعد')).toBeVisible()
    expect(
      stepper('الدراسة').getByRole('button', { name: 'زيادة' }),
    ).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('button', { name: 'تطبيق التوازن' })).toBeDisabled()
  })

  it('says what is left to give and enables Apply only at 9 points', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<RebalancePanel {...props} onClose={vi.fn()} />)
    const apply = screen.getByRole('button', { name: 'تطبيق التوازن' })
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    expect(screen.getByText('نقطة لم توزَّع بعد')).toBeVisible()
    expect(screen.getByText(/^كانت/)).toBeVisible()
    expect(apply).toBeDisabled()
    await user.click(stepper('الدراسة').getByRole('button', { name: 'زيادة' }))
    expect(screen.getByText('نقطة من العمل إلى الدراسة.')).toBeVisible()
    expect(apply).toBeEnabled()
  })

  it('gives a point to an area outside the plan, and sends only areas that count', async () => {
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
    await renderWithRouter(<RebalancePanel {...props} onClose={onClose} />)
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    await user.click(stepper('الصحة').getByRole('button', { name: 'زيادة' }))
    await user.click(screen.getByRole('button', { name: 'تطبيق التوازن' }))
    await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(body).toEqual({
      points: [
        { areaId: WORK_ID, points: 5 },
        { areaId: STUDY_ID, points: 3 },
        { areaId: HEALTH_ID, points: 1 },
      ],
    })
  })

  it('keeps the steps when a new area arrives', async () => {
    const user = userEvent.setup()
    const Grown = () => {
      const [areas, setAreas] = useState(props.areas.slice(0, 2))
      return (
        <>
          <button type="button" onClick={() => setAreas(props.areas)}>
            grow
          </button>
          <RebalancePanel {...props} areas={areas} onClose={vi.fn()} />
        </>
      )
    }
    await renderWithRouter(<Grown />)
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    await user.click(screen.getByRole('button', { name: 'grow' }))
    expect(stepper('العمل').getByText('5')).toBeVisible()
    await user.click(stepper('الصحة').getByRole('button', { name: 'زيادة' }))
    expect(screen.getByText('نقطة من العمل إلى الصحة.')).toBeVisible()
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
        <RebalancePanel {...props} onClose={onClose} />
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
    await renderWithRouter(<RebalancePanel {...props} onClose={vi.fn()} />)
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
    await renderWithRouter(<RebalancePanel {...props} onClose={onClose} />)
    await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
    await user.click(screen.getByRole('button', { name: 'إلغاء' }))
    expect(screen.getByText('تجاهل التغييرات؟')).toBeVisible()
    expect(onClose).not.toHaveBeenCalled()
  })

  describe('practised with the guide', () => {
    beforeEach(() => {
      Element.prototype.scrollIntoView = () => {}
    })

    function Practice({
      areas = props.areas,
      ...actions
    }: {
      areas?: typeof props.areas
      onClose: () => void
      onLater: () => void
    }) {
      const [slot, setSlot] = useState<HTMLElement | null>(null)
      return (
        <>
          <RebalancePanel
            {...props}
            areas={areas}
            onClose={actions.onClose}
            guide={{ slot, onLater: actions.onLater }}
          />
          <div ref={setSlot} />
        </>
      )
    }
    const open = async (areas?: typeof props.areas) => {
      const actions = { onClose: vi.fn(), onLater: vi.fn() }
      await renderWithRouter(<Practice areas={areas} {...actions} />)
      return actions
    }

    it('follows the point from one area to another, then puts it back', async () => {
      const user = userEvent.setup()
      const { onClose } = await open()
      expect(await screen.findByText('خذ نقطة من العمل')).toBeVisible()
      await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
      expect(screen.getByText('النقطة معك الآن')).toBeVisible()
      expect(screen.getByText(/^أعطها إلى الدراسة/)).toBeVisible()
      // Any other area is right too.
      await user.click(stepper('الصحة').getByRole('button', { name: 'زيادة' }))
      expect(screen.getByText('هكذا يتوازن أسبوعك')).toBeVisible()
      expect(
        screen.getByText(/^الصحة نحو 2 س، والعمل نحو 10 س 30 د/),
      ).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'أرجعه كما كان' }))
      expect(onClose).toHaveBeenCalledOnce()
      // It closes at once: what was practised is not a change to lose.
      expect(screen.queryByRole('alertdialog')).toBeNull()
    })

    it('keeps the new split when asked to', async () => {
      const user = userEvent.setup()
      let body: unknown
      server.use(
        http.post(
          `${apiUrl}/v1/plans/rebalance/:weekStart`,
          async ({ request }) => {
            body = await request.json()
            return HttpResponse.json({ data: planFixture() })
          },
        ),
      )
      const { onClose } = await open()
      await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
      await user.click(
        stepper('الدراسة').getByRole('button', { name: 'زيادة' }),
      )
      await user.click(screen.getByRole('button', { name: 'طبّقه' }))
      await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce())
      expect(JSON.stringify(body)).toContain('5')
    })

    it('asks for a new area when there is only one', async () => {
      const user = userEvent.setup()
      const { onLater } = await open([{ ...props.areas[0]!, points: 9 }])
      await user.click(stepper('العمل').getByRole('button', { name: 'إنقاص' }))
      expect(screen.getByText('أضف مجالًا جديدًا لتعطيها له.')).toBeVisible()
      await user.click(screen.getByRole('button', { name: 'أكمل لاحقًا' }))
      expect(onLater).toHaveBeenCalledOnce()
    })
  })
})
