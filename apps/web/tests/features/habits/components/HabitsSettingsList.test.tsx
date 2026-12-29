import { HOLD_MS } from '@/shared/components/common/HoldButton'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HabitEditorDialog, HabitsSettingsList } from '@/features/habits'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { todayFixture } from '../../../mocks/fixtures/today'
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

function mockApi(
  list: () => Response,
  today: () => Response | Promise<Response> = () =>
    HttpResponse.json({ data: todayFixture() }),
) {
  const bodies: { method: string; body: unknown }[] = []
  server.use(
    http.get(url('/habits/list'), list),
    http.get(url('/today'), today),
    http.post(url('/habits/create'), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      bodies.push({ method: 'create', body })
      return HttpResponse.json(
        { data: habitFixture({ id: 'new', ...body }) },
        { status: 201 },
      )
    }),
    http.put(url('/habits/update/:id'), async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>
      bodies.push({ method: 'update', body })
      return HttpResponse.json({ data: habitFixture(body) })
    }),
  )
  return bodies
}

const listOf =
  (...habits: ReturnType<typeof habitFixture>[]) =>
  () =>
    HttpResponse.json({ data: habits })

describe('HabitsSettingsList', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('offers ready habits in the first plan, each one until it is there', async () => {
    const user = userEvent.setup()
    const list = [habitFixture({ id: 'mine', name: 'رياضة' })]
    const bodies = mockApi(() => HttpResponse.json({ data: list }))
    await renderWithRouter(<HabitsSettingsList ideas />)
    await user.click(
      await screen.findByRole('button', { name: /قراءة القرآن/ }),
    )
    await waitFor(() =>
      expect(bodies).toEqual([
        {
          method: 'create',
          body: {
            name: 'قراءة القرآن',
            block: 'after_fajr',
            swatch: 'forest',
            minutes: 30,
          },
        },
      ]),
    )
    expect(screen.queryByRole('button', { name: /رياضة بعد/ })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'عادة أخرى' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('shows pending, then each habit with its block, length and time', async () => {
    mockApi(listOf(habitFixture()))
    await renderWithRouter(<HabitsSettingsList />)
    expect(screen.getByLabelText('جارٍ التنفيذ…')).toBeInTheDocument()
    const item = await screen.findByRole('listitem')
    expect(item).toHaveTextContent('قراءة القرآن')
    expect(item).toHaveTextContent('بعد الفجر · 30 د · \u206606:30–07:00\u2069')
    expect(
      within(item).getByRole('button', { name: 'تعديل قراءة القرآن' }),
    ).toBeVisible()
  })

  it('shows the catalogue message and retries after an error', async () => {
    const user = userEvent.setup()
    let fail = true
    mockApi(() =>
      fail
        ? HttpResponse.json(errorFixture('habits', 'notFound'), {
            status: 404,
          })
        : HttpResponse.json({ data: [] }),
    )
    await renderWithRouter(<HabitsSettingsList />)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('تعذّر تحميل العادات.')
    expect(alert).toHaveTextContent('لم نعثر على هذه العادة.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await screen.findByText('لا عادات بعد')).toBeVisible()
  })

  it('deletes a habit only after the confirmation, then closes the editor', async () => {
    const user = userEvent.setup()
    let habits = [habitFixture()]
    mockApi(() => HttpResponse.json({ data: habits }))
    server.use(
      http.delete(url('/habits/delete/:id'), () => {
        habits = []
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await renderWithRouter(<HabitsSettingsList />)
    await user.click(
      await screen.findByRole('button', { name: 'تعديل قراءة القرآن' }),
    )
    await user.click(await screen.findByRole('button', { name: 'حذف العادة' }))
    const confirm = await screen.findByRole('alertdialog', {
      name: 'حذف قراءة القرآن؟',
    })
    expect(habits).toHaveLength(1)
    // Held, not clicked (HoldButton).
    await user.pointer({
      keys: '[MouseLeft>]',
      target: within(confirm).getByRole('button', { name: 'حذف' }),
    })
    expect(
      await screen.findByText('لا عادات بعد', {}, { timeout: HOLD_MS * 2 }),
    ).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('adds a habit with a length and previews its daily time', async () => {
    const user = userEvent.setup()
    const bodies = mockApi(listOf())
    await renderWithRouter(<HabitsSettingsList />)
    await user.click(await screen.findByRole('button', { name: 'إضافة عادة' }))
    const dialog = await screen.findByRole('dialog', { name: 'عادة جديدة' })
    await user.type(within(dialog).getByLabelText('الاسم'), 'رياضة')
    await user.click(within(dialog).getByRole('radio', { name: '1 س' }))
    // after_fajr starts 04:45 in the fixture.
    expect(
      within(dialog).getByText('يوميًا \u206604:45–05:45\u2069'),
    ).toBeVisible()
    await user.click(
      within(dialog).getByRole('button', { name: 'إضافة العادة' }),
    )
    await waitFor(() =>
      expect(bodies).toEqual([
        {
          method: 'create',
          body: {
            name: 'رياضة',
            swatch: 'violet',
            block: 'after_fajr',
            minutes: 60,
          },
        },
      ]),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it("shows the editor pending, then the catalogue message with a retry when today's blocks fail", async () => {
    const user = userEvent.setup()
    let fail = true
    mockApi(listOf(), async () => {
      // Slow enough to see the pending state.
      await delay(100)
      return fail
        ? HttpResponse.json(errorFixture('habits', 'notToday'), {
            status: 422,
          })
        : HttpResponse.json({ data: todayFixture() })
    })
    await renderWithRouter(<HabitsSettingsList />)
    await user.click(await screen.findByRole('button', { name: 'إضافة عادة' }))
    const dialog = await screen.findByRole('dialog', { name: 'عادة جديدة' })
    expect(within(dialog).getByLabelText('جارٍ التنفيذ…')).toBeInTheDocument()
    const alert = await within(dialog).findByRole('alert')
    expect(alert).toHaveTextContent('تعذّر تحميل فترات اليوم.')
    expect(alert).toHaveTextContent(
      'تتغيّر العادة لليوم، وللأمس حتى العشاء فقط.',
    )
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    // The form replaces the loading dialog.
    expect(await screen.findByLabelText('الاسم')).toBeVisible()
  })

  it('says a habit is not found when it is gone from the list', async () => {
    mockApi(listOf(habitFixture()))
    await renderWithRouter(
      <HabitEditorDialog habitId="gone" onClose={() => undefined} />,
    )
    const dialog = await screen.findByRole('dialog', { name: 'وقت العادة' })
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'لم نعثر على هذه العادة.',
    )
  })

  it('edits a habit in "وقت {habit}"', async () => {
    const user = userEvent.setup()
    const bodies = mockApi(listOf(habitFixture()))
    await renderWithRouter(<HabitsSettingsList />)
    await user.click(
      await screen.findByRole('button', { name: 'تعديل قراءة القرآن' }),
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'وقت قراءة القرآن',
    })
    await user.click(within(dialog).getByRole('radio', { name: '1 س 30 د' }))
    await user.click(
      within(dialog).getByRole('button', { name: 'حفظ التغييرات' }),
    )
    await waitFor(() =>
      expect(bodies).toEqual([
        {
          method: 'update',
          body: {
            name: 'قراءة القرآن',
            swatch: 'forest',
            block: 'after_fajr',
            minutes: 90,
          },
        },
      ]),
    )
  })
})
