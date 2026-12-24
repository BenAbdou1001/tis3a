import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { NoteDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { NotesCard } from '@/features/notes'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { areasFixture, STUDY_ID, WORK_ID } from '../../../mocks/fixtures/areas'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { taskFixture } from '../../../mocks/fixtures/tasks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

const note = (id: string, text: string, areaId: string | null): NoteDto => ({
  id,
  text,
  areaId,
  createdAt: '2026-06-18T10:00:00.000Z',
  doneAt: null,
})

/** A small server of notes: what was written, and the open ones left. */
function mockApi(open: NoteDto[]) {
  let notes = open
  const calls: unknown[] = []
  server.use(
    http.get(url('/notes/list'), () => HttpResponse.json({ data: notes })),
    http.post(url('/notes/create'), async ({ request }) => {
      const body = (await request.json()) as { text: string; areaId?: string }
      calls.push(body)
      const created = note('new', body.text, body.areaId ?? null)
      notes = [created, ...notes]
      return HttpResponse.json({ data: created })
    }),
    http.put(url('/notes/update/:id'), async ({ request, params }) => {
      const { done } = (await request.json()) as { done: boolean }
      calls.push({ id: params.id, done })
      notes = done ? notes.filter((n) => n.id !== params.id) : open
      return HttpResponse.json({ data: open.find((n) => n.id === params.id) })
    }),
    http.delete(url('/notes/delete/:id'), ({ params }) => {
      calls.push({ deleted: params.id })
      notes = notes.filter((n) => n.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(url('/notes/to-task/:id'), async ({ request, params }) => {
      calls.push({ task: params.id, body: await request.json() })
      notes = notes.filter((n) => n.id !== params.id)
      return HttpResponse.json({ data: taskFixture() })
    }),
  )
  return calls
}

const render = (areaId: string | null) =>
  renderWithRouter(
    <>
      <main>
        <NotesCard areas={areasFixture()} areaId={areaId} />
      </main>
      <AppToaster />
    </>,
  )

/** The notes, without the toasts (list items too). */
const rows = () => within(screen.getByRole('main')).findAllByRole('listitem')

const three = () => [
  note('w', 'إرسال الفاتورة', WORK_ID),
  note('s', 'كتاب الإحصاء', STUDY_ID),
  note('g', 'شراء مصباح', null),
]

describe('NotesCard', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the open notes of every area with their area', async () => {
    mockApi(three())
    await render(null)
    const items = await rows()
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('إرسال الفاتورةالعمل·18 يونيو')
    expect(items[2]).toHaveTextContent('شراء مصباح18 يونيو')
  })

  it('while working shows only that area, and a new note goes to it', async () => {
    const user = userEvent.setup()
    const calls = mockApi(three())
    await render(WORK_ID)
    expect(screen.getByRole('heading', { name: 'ملاحظات العمل' })).toBeVisible()
    expect(await rows()).toHaveLength(1)
    await user.type(screen.getByLabelText('ملاحظة جديدة'), '  اتصال  {Enter}')
    expect(await screen.findByText('اتصال')).toBeVisible()
    expect(calls).toEqual([{ text: 'اتصال', areaId: WORK_ID }])
    expect(screen.getByLabelText('ملاحظة جديدة')).toHaveValue('')
  })

  it('writes a general note when no area is chosen', async () => {
    const user = userEvent.setup()
    const calls = mockApi([])
    await render(null)
    await user.type(screen.getByLabelText('ملاحظة جديدة'), 'مصباح{Enter}')
    await waitFor(() => expect(calls).toEqual([{ text: 'مصباح' }]))
  })

  it('keeps the line in the field when it could not be saved', async () => {
    const user = userEvent.setup()
    mockApi([])
    server.use(
      http.post(url('/notes/create'), () =>
        HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 }),
      ),
    )
    await render(null)
    await user.type(screen.getByLabelText('ملاحظة جديدة'), 'مصباح{Enter}')
    await screen.findAllByText('تعذّر إكمال العملية. حاول مرة أخرى.')
    expect(screen.getByLabelText('ملاحظة جديدة')).toHaveValue('مصباح')
  })

  it('ticks a note off at once, and Undo brings it back', async () => {
    const user = userEvent.setup()
    const calls = mockApi(three())
    await render(null)
    await user.click(
      await screen.findByRole('checkbox', {
        name: 'إنجاز الملاحظة: شراء مصباح',
      }),
    )
    await waitFor(() => expect(screen.queryByText('شراء مصباح')).toBeNull())
    await user.click(
      (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!,
    )
    expect(await screen.findByText('شراء مصباح')).toBeVisible()
    expect(calls).toEqual([
      { id: 'g', done: true },
      { id: 'g', done: false },
    ])
  })

  it('brings a note back when ticking it off failed', async () => {
    const user = userEvent.setup()
    mockApi(three())
    server.use(
      http.put(url('/notes/update/:id'), () =>
        HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 }),
      ),
    )
    await render(null)
    await user.click(
      await screen.findByRole('checkbox', {
        name: 'إنجاز الملاحظة: شراء مصباح',
      }),
    )
    await screen.findAllByText('تعذّر إكمال العملية. حاول مرة أخرى.')
    expect(await screen.findByText('شراء مصباح')).toBeVisible()
  })

  it('turns a note of an area into a task in one step; a general one asks for the area', async () => {
    const user = userEvent.setup()
    const calls = mockApi(three())
    await render(null)
    await user.click(
      await screen.findByRole('button', {
        name: 'تحويل إلى مهمة: إرسال الفاتورة',
      }),
    )
    await waitFor(() => expect(calls).toEqual([{ task: 'w', body: {} }]))
    await user.click(
      await screen.findByRole('button', { name: 'تحويل إلى مهمة: شراء مصباح' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: 'الدراسة' }))
    await waitFor(() =>
      expect(calls[1]).toEqual({ task: 'g', body: { areaId: STUDY_ID } }),
    )
  })

  it('keeps a long list in the card, all of it reachable, with its count', async () => {
    mockApi(
      Array.from({ length: 30 }, (_, i) => note(`n${i}`, `سطر ${i}`, null)),
    )
    await render(null)
    expect(await rows()).toHaveLength(30)
    expect(screen.getByText('30')).toBeVisible()
  })

  it('says it is empty, and shows a failed load with a retry', async () => {
    const user = userEvent.setup()
    let fail = true
    server.use(
      http.get(url('/notes/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'unknown'), { status: 500 })
          : HttpResponse.json({ data: [] }),
      ),
    )
    await render(null)
    const alert = await screen.findByRole('alert')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(
      await screen.findByText(
        'لا ملاحظات مفتوحة. تبقى الملاحظة هنا حتى تنجزها.',
      ),
    ).toBeVisible()
  })

  it('deletes a note at once, and Undo writes it again in its area', async () => {
    const user = userEvent.setup()
    const calls = mockApi(three())
    await render(null)
    await user.click(
      await screen.findByRole('button', {
        name: 'حذف الملاحظة: إرسال الفاتورة',
      }),
    )
    await waitFor(async () => expect(await rows()).toHaveLength(2))
    await user.click(
      (await screen.findAllByRole('button', { name: 'تراجع' }))[0]!,
    )
    await waitFor(async () => expect(await rows()).toHaveLength(3))
    expect(calls).toEqual([
      { deleted: 'w' },
      { text: 'إرسال الفاتورة', areaId: WORK_ID },
    ])
  })
})
