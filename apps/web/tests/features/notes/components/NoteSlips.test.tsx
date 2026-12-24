import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { NoteDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { NoteSlips } from '@/features/notes'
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

function mockApi(notes: NoteDto[]) {
  const calls: unknown[] = []
  server.use(
    http.get(url('/notes/list'), () => HttpResponse.json({ data: notes })),
    http.post(url('/notes/create'), async ({ request }) => {
      calls.push(await request.json())
      return HttpResponse.json({ data: note('new', '', null) })
    }),
    http.put(url('/notes/update/:id'), async ({ request, params }) => {
      calls.push({ id: params.id, body: await request.json() })
      return HttpResponse.json({ data: notes[0] })
    }),
    http.post(url('/notes/to-task/:id'), async ({ request, params }) => {
      calls.push({ task: params.id, body: await request.json() })
      return HttpResponse.json({ data: taskFixture() })
    }),
  )
  return calls
}

const render = (areaId: string | null) =>
  renderWithRouter(<NoteSlips areas={areasFixture()} areaId={areaId} />)

const many = () => [
  ...Array.from({ length: 5 }, (_, i) => note(`w${i}`, `عمل ${i}`, WORK_ID)),
  note('g', 'شراء مصباح', null),
]

describe('NoteSlips', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('shows the latest three of an area, and all of them in the list', async () => {
    const user = userEvent.setup()
    mockApi(many())
    await render(WORK_ID)
    expect(await screen.findAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('heading', { name: 'ملاحظات العمل' })).toBeVisible()
    expect(screen.queryByText('شراء مصباح')).toBeNull()
    // Nothing to tick on the page: a note is not a task.
    expect(screen.queryByRole('checkbox')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'عرض الكل (5)' }))
    const list = within(await screen.findByRole('dialog'))
    expect(list.getAllByRole('listitem')).toHaveLength(5)
  })

  it('keeps the notes of no area apart, and writes one without asking for an area', async () => {
    const user = userEvent.setup()
    const calls = mockApi(many())
    await render(null)
    expect(await screen.findByText('شراء مصباح')).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'أضف ملاحظة' }))
    const list = within(await screen.findByRole('dialog'))
    expect(list.queryByRole('combobox')).toBeNull()
    await user.type(list.getByLabelText('ملاحظة جديدة'), 'مصباح{Enter}')
    await waitFor(() => expect(calls).toEqual([{ text: 'مصباح' }]))
  })

  it('finishes a note and turns one into a task from the list', async () => {
    const user = userEvent.setup()
    const calls = mockApi(many())
    await render(null)
    await user.click(
      await screen.findByRole('button', { name: 'عرض الكل (1)' }),
    )
    await user.click(
      await screen.findByRole('button', { name: 'تحويل إلى مهمة: شراء مصباح' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: 'الدراسة' }))
    await waitFor(() =>
      expect(calls).toEqual([{ task: 'g', body: { areaId: STUDY_ID } }]),
    )
    await user.click(
      await screen.findByRole('button', {
        name: 'إنجاز الملاحظة: شراء مصباح',
      }),
    )
    await waitFor(() =>
      expect(calls[1]).toEqual({ id: 'g', body: { done: true } }),
    )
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
    expect(await screen.findByText('اكتب ما لا يخص مجالًا بعينه.')).toBeVisible()
  })
})
