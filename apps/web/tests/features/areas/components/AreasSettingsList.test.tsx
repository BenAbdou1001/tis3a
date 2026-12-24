import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AreaDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AreasSettingsList } from '@/features/areas'
import { moveTo } from '@/features/areas/api/mappers'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import {
  areaFixture,
  areasFixture,
  STUDY_ID,
} from '../../../mocks/fixtures/areas'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

const three = () => [
  ...areasFixture(),
  areaFixture({ id: 'family', name: 'الأسرة', position: 2, subCategories: [] }),
]

function mockApi(initial: AreaDto[], fail = false) {
  let areas = initial
  const updates: unknown[] = []
  server.use(
    http.get(url('/areas/list'), () => HttpResponse.json({ data: areas })),
    http.put(url('/areas/update/:id'), async ({ params, request }) => {
      const body = (await request.json()) as { position: number }
      updates.push({ id: params.id, ...body })
      if (fail) {
        return HttpResponse.json(errorFixture('app', 'forbidden'), {
          status: 403,
        })
      }
      areas = moveTo(areas, String(params.id), body.position)
      return HttpResponse.json({ data: areas[body.position] })
    }),
  )
  return updates
}

const names = () =>
  screen
    .getAllByRole('listitem')
    .map((item) => /العمل|الدراسة|الأسرة/.exec(item.textContent)?.[0])

describe('AreasSettingsList', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('lists the areas with their sub-categories and opens the editor', async () => {
    mockApi(three())
    await renderWithRouter(<AreasSettingsList />)
    const [work, , family] = await screen.findAllByRole('listitem')
    expect(work).toHaveTextContent('العملفئتان فرعيتان')
    expect(family).toHaveTextContent('الأسرةبلا فئات فرعية')
    await userEvent.click(
      within(work!).getByRole('button', { name: 'تعديل العمل' }),
    )
    expect(
      await screen.findByRole('dialog', { name: 'تعديل المجال' }),
    ).toBeVisible()
  })

  it('moves an area step by step, and not past the ends', async () => {
    const updates = mockApi(three())
    await renderWithRouter(<AreasSettingsList />)
    const down = await screen.findByRole('button', {
      name: 'نقل الدراسة إلى الأسفل',
    })
    expect(
      screen.getByRole('button', { name: 'نقل العمل إلى الأعلى' }),
    ).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(down)
    expect(names()).toEqual(['العمل', 'الأسرة', 'الدراسة'])
    // Already last: nothing is sent.
    await userEvent.click(
      screen.getByRole('button', { name: 'نقل الدراسة إلى الأسفل' }),
    )
    const up = () =>
      screen.getByRole('button', { name: 'نقل الدراسة إلى الأعلى' })
    await userEvent.click(up())
    await userEvent.click(up())
    expect(names()).toEqual(['الدراسة', 'العمل', 'الأسرة'])
    await waitFor(() =>
      expect(updates).toEqual([
        { id: STUDY_ID, position: 2 },
        { id: STUDY_ID, position: 1 },
        { id: STUDY_ID, position: 0 },
      ]),
    )
  })

  it('puts the area back when the move fails', async () => {
    mockApi(three(), true)
    await renderWithRouter(
      <>
        <AreasSettingsList />
        <AppToaster />
      </>,
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'نقل العمل إلى الأسفل' }),
    )
    expect(
      await screen.findAllByText('تعذّر إكمال العملية. حاول مرة أخرى.'),
    ).not.toHaveLength(0)
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'نقل العمل إلى الأعلى' }),
      ).toHaveAttribute('aria-disabled', 'true'),
    )
  })

  it('invites to add the first area, and retries after an error', async () => {
    let fail = true
    server.use(
      http.get(url('/areas/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: [] }),
      ),
    )
    await renderWithRouter(<AreasSettingsList />)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'تعذّر تحميل المجالات.',
    )
    fail = false
    await userEvent.click(
      screen.getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await screen.findByText('لا مجالات بعد')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'إضافة مجال' }))
    expect(
      await screen.findByRole('dialog', { name: 'مجال جديد' }),
    ).toBeVisible()
  })
})
