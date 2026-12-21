import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AreaDto, AreaUpdateRequest } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { AreaEditorDialog, useAreas } from '@/features/areas'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { Dot } from '@/shared/components/common/Dot'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import {
  areaFixture,
  areasFixture,
  WORK_ID,
} from '../../../mocks/fixtures/areas'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

interface Calls {
  creates: unknown[]
  updates: { id: string; body: AreaUpdateRequest }[]
}

function mockApi(initial: AreaDto[] = areasFixture()): Calls {
  let areas = initial
  const calls: Calls = { creates: [], updates: [] }
  server.use(
    http.get(url('/areas/list'), () => HttpResponse.json({ data: areas })),
    http.post(url('/areas/create'), async ({ request }) => {
      const body = (await request.json()) as {
        name: string
        swatch: AreaDto['swatch']
      }
      calls.creates.push(body)
      if (areas.some((area) => area.name === body.name)) {
        return HttpResponse.json(errorFixture('areas', 'nameTaken'), {
          status: 409,
        })
      }
      const created = areaFixture({
        ...body,
        id: 'new-area',
        position: areas.length,
        subCategories: [],
      })
      areas = [...areas, created]
      return HttpResponse.json({ data: created }, { status: 201 })
    }),
    http.put(url('/areas/update/:id'), async ({ params, request }) => {
      const body = (await request.json()) as AreaUpdateRequest
      calls.updates.push({ id: String(params.id), body })
      areas = areas.map((area) =>
        area.id === params.id
          ? {
              ...area,
              ...body,
              subCategories: (body.subCategories ?? area.subCategories).map(
                (sub, index) => ({
                  id: sub.id ?? `sub-${index}`,
                  name: sub.name,
                }),
              ),
            }
          : area,
      )
      return HttpResponse.json({
        data: areas.find((area) => area.id === params.id),
      })
    }),
  )
  return calls
}

// Every dot of the areas list, as other screens draw it (Week, the plan form).
function AreaDots() {
  const areas = useAreas()
  return (
    <ul>
      {areas.data?.map((area) => (
        <li key={area.id} data-testid={`dot-${area.id}`}>
          <Dot swatch={area.swatch} />
        </li>
      ))}
    </ul>
  )
}

function Harness({ areaId }: { areaId?: string }) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <AreaDots />
      <AreaEditorDialog open={open} onOpenChange={setOpen} areaId={areaId} />
      <AppToaster />
    </>
  )
}

const dialog = () => screen.findByRole('dialog')
// The test router mounts sonner's toaster next to the app's, so a toast can show twice.
const toastText = async (text: string) => (await screen.findAllByText(text))[0]
// The dialog once the areas have loaded and the form shows.
const editorDialog = async () => {
  await screen.findByLabelText('الاسم')
  return screen.getByRole('dialog')
}

describe('AreaEditorDialog', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('creates an area with the first unused swatch preselected and confirms it', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Harness />)

    const editor = await editorDialog()
    expect(
      within(editor).getByRole('heading', { name: 'مجال جديد' }),
    ).toBeVisible()
    // Violet and slate are used: ochre is the first unused.
    expect(
      within(editor).getByRole('radio', { name: 'أصفر ترابي' }),
    ).toBeChecked()
    await user.type(within(editor).getByLabelText('الاسم'), 'الرياضة')
    await user.click(
      within(editor).getByRole('button', { name: 'إنشاء المجال' }),
    )

    expect(await toastText('تم حفظ الرياضة')).toBeVisible()
    expect(calls.creates).toEqual([{ name: 'الرياضة', swatch: 'ochre' }])
    // No sub-categories: no second call.
    expect(calls.updates).toEqual([])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('shows a duplicate name as an error on the name field', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Harness />)

    const editor = await editorDialog()
    const name = within(editor).getByLabelText('الاسم')
    await user.type(name, 'العمل')
    await user.click(
      within(editor).getByRole('button', { name: 'إنشاء المجال' }),
    )

    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'true'))
    expect(name).toHaveAccessibleDescription('لديك مجال بهذا الاسم.')
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('updates every visible dot of the area after a colour change', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Harness areaId={WORK_ID} />)

    const editor = await editorDialog()
    expect(
      within(editor).getByRole('heading', { name: 'تعديل المجال' }),
    ).toBeVisible()
    const dot = () =>
      screen.getByTestId(`dot-${WORK_ID}`).querySelector('span') as Element
    expect(dot()).toHaveClass('bg-swatch-violet')

    await user.click(within(editor).getByRole('radio', { name: 'وردي' }))
    await user.click(
      within(editor).getByRole('button', { name: 'حفظ التغييرات' }),
    )

    expect(await toastText('تم حفظ العمل')).toBeVisible()
    await waitFor(() => expect(dot()).toHaveClass('bg-swatch-rose'))
    expect(calls.updates[0]?.body.swatch).toBe('rose')
  })

  it('adds, renames, reorders with the keyboard and removes sub-categories, sent in order', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Harness areaId={WORK_ID} />)
    const editor = await editorDialog()

    await user.type(
      within(editor).getByLabelText('اسم فئة فرعية جديدة'),
      'المبيعات{Enter}',
    )
    const second = within(editor).getByLabelText('اسم الفئة الفرعية 2')
    await user.clear(second)
    await user.type(second, 'المنتجات')
    // Keyboard only: "move up" of the third row, Enter twice; focus stays on it at the top.
    const up = within(editor).getByRole('button', {
      name: 'نقل المبيعات إلى الأعلى',
    })
    up.focus()
    await user.keyboard('{Enter}{Enter}')
    expect(up).toHaveFocus()
    expect(up).toHaveAttribute('aria-disabled', 'true')
    await user.click(
      within(editor).getByRole('button', { name: 'حذف التسويق' }),
    )
    // The removed row's button is gone: focus stays in the list.
    expect(within(editor).getByLabelText('اسم فئة فرعية جديدة')).toHaveFocus()
    await user.click(
      within(editor).getByRole('button', { name: 'حفظ التغييرات' }),
    )

    await toastText('تم حفظ العمل')
    expect(calls.updates[0]?.body.subCategories).toEqual([
      { name: 'المبيعات' },
      { id: '9c4f5d6e-7081-4c92-9da3-c5e6f708192a', name: 'المنتجات' },
    ])
  })

  it('creates a new area with sub-categories in a second call', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Harness />)
    const editor = await editorDialog()

    await user.type(within(editor).getByLabelText('الاسم'), 'الرياضة')
    await user.type(
      within(editor).getByLabelText('اسم فئة فرعية جديدة'),
      'الجري{Enter}',
    )
    await user.click(
      within(editor).getByRole('button', { name: 'إنشاء المجال' }),
    )

    await toastText('تم حفظ الرياضة')
    expect(calls.updates).toEqual([
      { id: 'new-area', body: { subCategories: [{ name: 'الجري' }] } },
    ])
  })

  it('shows the empty sub-category note', async () => {
    mockApi()
    await renderWithRouter(<Harness />)

    expect(
      within(await editorDialog()).getByText('لا فئات فرعية بعد'),
    ).toBeVisible()
  })

  it('asks before discarding edits and keeps the dialog when declined', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Harness areaId={WORK_ID} />)
    const editor = await editorDialog()

    await user.type(within(editor).getByLabelText('الاسم'), ' جديد')
    await user.click(within(editor).getByRole('button', { name: 'إلغاء' }))
    const ask = await screen.findByRole('alertdialog', {
      name: 'تجاهل التغييرات؟',
    })
    await user.click(within(ask).getByRole('button', { name: 'إلغاء' }))
    expect(screen.getByRole('dialog')).toBeVisible()

    await user.keyboard('{Escape}')
    await user.click(
      within(
        await screen.findByRole('alertdialog', { name: 'تجاهل التغييرات؟' }),
      ).getByRole('button', { name: 'تجاهل' }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('shows a skeleton while the areas load', async () => {
    server.use(http.get(url('/areas/list'), () => new Promise<never>(() => {})))
    await renderWithRouter(<Harness areaId={WORK_ID} />)

    expect(
      within(await dialog()).getByLabelText('جارٍ التنفيذ…'),
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('shows the catalogue message and retries when the areas fail to load', async () => {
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
    await renderWithRouter(<Harness areaId={WORK_ID} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('لم نعثر على هذا المجال.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )

    expect(await screen.findByLabelText('الاسم')).toHaveValue('العمل')
  })

  it('archives an area after a confirmation and drops it from the list', async () => {
    mockApi()
    const archived: string[] = []
    server.use(
      // Like the API: an archived area leaves the list.
      http.get(url('/areas/list'), () =>
        HttpResponse.json({
          data: areasFixture().filter((area) => !archived.includes(area.id)),
        }),
      ),
      http.post(url('/areas/archive/:id'), ({ params }) => {
        archived.push(String(params.id))
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderWithRouter(<Harness areaId={WORK_ID} />)
    const editor = await editorDialog()
    await userEvent.click(
      within(editor).getByRole('button', { name: 'أرشفة المجال' }),
    )
    const confirm = await screen.findByRole('alertdialog')
    expect(within(confirm).getByText('أرشفة العمل؟')).toBeVisible()
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'أرشفة' }),
    )
    await waitFor(() => expect(archived).toEqual([WORK_ID]))
    expect(await toastText('أُرشف العمل')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(screen.queryByTestId(`dot-${WORK_ID}`)).not.toBeInTheDocument(),
    )
    expect(
      screen.queryByText('لم نعثر على هذا المجال.'),
    ).not.toBeInTheDocument()
  })

  it('lists the open tasks and keeps the dialog when the area still has some', async () => {
    mockApi()
    server.use(
      http.post(url('/areas/archive/:id'), () =>
        HttpResponse.json(
          errorFixture('areas', 'hasOpenTasks', {
            tasks: [{ id: 't1', title: 'كتابة التقرير' }],
          }),
          { status: 409 },
        ),
      ),
    )
    await renderWithRouter(<Harness areaId={WORK_ID} />)
    const editor = await editorDialog()
    await userEvent.click(
      within(editor).getByRole('button', { name: 'أرشفة المجال' }),
    )
    const confirm = await screen.findByRole('alertdialog')
    await userEvent.click(
      within(confirm).getByRole('button', { name: 'أرشفة' }),
    )
    expect(
      await within(confirm).findByText(
        'أنجز مهامه المفتوحة أو انقلها إلى مجال آخر، ثم أرشفه.',
      ),
    ).toBeVisible()
    const list = within(confirm).getByRole('list', { name: 'المهام المفتوحة' })
    expect(within(list).getByText('كتابة التقرير')).toBeVisible()
  })

  it('offers no archive while creating', async () => {
    mockApi()
    await renderWithRouter(<Harness />)
    const editor = await editorDialog()
    expect(
      within(editor).queryByRole('button', { name: 'أرشفة المجال' }),
    ).not.toBeInTheDocument()
  })
})
