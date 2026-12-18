import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  AreaDto,
  TaskCreateRequest,
  TaskUpdateRequest,
} from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QuickAddDialog, TaskEditorDialog } from '@/features/tasks'
import type { Task } from '@/features/tasks'
import { toTask } from '@/features/tasks/api/mappers'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { useQuickAddStore } from '@/shared/stores/quick-add-store'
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

interface Calls {
  creates: TaskCreateRequest[]
  updates: { id: string; body: TaskUpdateRequest }[]
  deletes: string[]
}

function mockApi(areas: AreaDto[] = areasFixture()): Calls {
  const calls: Calls = { creates: [], updates: [], deletes: [] }
  server.use(
    http.get(url('/areas/list'), () => HttpResponse.json({ data: areas })),
    http.post(url('/tasks/create'), async ({ request }) => {
      const body = (await request.json()) as TaskCreateRequest
      calls.creates.push(body)
      return HttpResponse.json(
        {
          data: taskFixture({
            ...body,
            id: `created-${calls.creates.length}`,
            notes: body.notes ?? null,
            subCategoryId: body.subCategoryId ?? null,
          }),
        },
        { status: 201 },
      )
    }),
    http.put(url('/tasks/update/:id'), async ({ params, request }) => {
      const body = (await request.json()) as TaskUpdateRequest
      calls.updates.push({ id: String(params.id), body })
      return HttpResponse.json({ data: taskFixture({ id: String(params.id) }) })
    }),
    http.delete(url('/tasks/delete/:id'), ({ params }) => {
      calls.deletes.push(String(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return calls
}

function Editor({ task }: { task?: Task }) {
  const [open, setOpen] = useState(true)
  return (
    <>
      <TaskEditorDialog open={open} onOpenChange={setOpen} task={task} />
      <AppToaster />
    </>
  )
}

// The test router mounts sonner's toaster next to the app's, so a toast can show twice.
const toastText = async (text: string) => (await screen.findAllByText(text))[0]

// The dialog once the areas have loaded and the form shows.
const editorDialog = async () => {
  await screen.findByLabelText('العنوان')
  return screen.getByRole('dialog')
}

describe('TaskEditorDialog', () => {
  useFetchAdapter()
  beforeEach(() => {
    stubBrowserGlobals()
    // Radix Select needs these; jsdom has neither.
    Element.prototype.hasPointerCapture = () => false
    Element.prototype.scrollIntoView = () => {}
    // Radix Switch and Checkbox measure their thumb.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    act(() => useQuickAddStore.getState().setOpen(false))
  })
  afterEach(restoreBrowserGlobals)

  it('opens quick add with n, creates on Enter in the title and names the area', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(
      <>
        <QuickAddDialog />
        <AppToaster />
      </>,
    )

    expect(screen.queryByRole('dialog')).toBeNull()
    await user.keyboard('n')
    const editor = await editorDialog()
    expect(
      within(editor).getByRole('heading', { name: 'مهمة جديدة' }),
    ).toBeVisible()
    const title = within(editor).getByLabelText('العنوان')
    expect(title).toHaveFocus()
    // `n` typed in a field stays text.
    await user.type(title, 'مراجعة العقد n{Enter}')

    expect(await toastText('أُضيفت إلى العمل')).toBeVisible()
    expect(calls.creates).toEqual([
      {
        title: 'مراجعة العقد n',
        areaId: WORK_ID,
        thisWeek: true,
        isGoal: false,
      },
    ])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('does not open quick add from n while an input has focus', async () => {
    mockApi()
    const user = userEvent.setup()
    await renderWithRouter(
      <>
        <input aria-label="search" />
        <QuickAddDialog />
      </>,
    )

    await user.type(screen.getByLabelText('search'), 'n')

    expect(screen.getByLabelText('search')).toHaveValue('n')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it("lists only the chosen area's sub-categories and clears the pick when the area changes", async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Editor />)
    const editor = await editorDialog()
    const subSelect = () =>
      within(editor).getByRole('combobox', {
        name: 'الفئة الفرعية (اختيارية)',
      })

    await user.click(subSelect())
    expect(
      (await screen.findAllByRole('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual(['بلا فئة فرعية', 'التسويق', 'المنتج'])
    await user.click(screen.getByRole('option', { name: 'المنتج' }))

    await user.click(within(editor).getByRole('combobox', { name: 'المجال' }))
    await user.click(await screen.findByRole('option', { name: 'الدراسة' }))
    expect(subSelect()).toHaveTextContent('بلا فئة فرعية')
    await user.click(subSelect())
    expect(
      (await screen.findAllByRole('option')).map(
        (option) => option.textContent,
      ),
    ).toEqual(['بلا فئة فرعية', 'الرياضيات'])
    await user.keyboard('{Escape}')

    await user.type(within(editor).getByLabelText('العنوان'), 'تمارين')
    await user.click(
      within(editor).getByRole('button', { name: 'إضافة المهمة' }),
    )
    await toastText('أُضيفت إلى الدراسة')
    expect(calls.creates[0]).toEqual({
      title: 'تمارين',
      areaId: STUDY_ID,
      thisWeek: true,
      isGoal: false,
    })
  })

  it('marks a task done from the editor', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    await renderWithRouter(<Editor task={toTask(taskFixture())} />)
    const editor = await editorDialog()

    expect(
      within(editor).getByRole('heading', { name: 'تعديل المهمة' }),
    ).toBeVisible()
    await user.click(within(editor).getByRole('checkbox', { name: 'منجزة' }))
    await user.click(
      within(editor).getByRole('button', { name: 'حفظ التغييرات' }),
    )

    await toastText('حُفظت المهمة')
    expect(calls.updates[0]?.body).toMatchObject({
      done: true,
      notes: 'النسخة العربية أولًا',
    })
  })

  it('deletes at once and restores the task in the same area with Undo', async () => {
    const calls = mockApi()
    const user = userEvent.setup()
    const task = taskFixture({ isGoal: true, doneAt: '2026-12-17T10:00:00Z' })
    await renderWithRouter(<Editor task={toTask(task)} />)
    const editor = await editorDialog()

    await user.click(within(editor).getByRole('button', { name: 'حذف المهمة' }))

    expect(await toastText('حُذفت المهمة')).toBeVisible()
    expect(calls.deletes).toEqual([task.id])
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const [undo] = await screen.findAllByRole('button', { name: 'تراجع' })
    await user.click(undo as HTMLElement)

    await waitFor(() => expect(calls.updates).toHaveLength(1))
    expect(calls.creates).toEqual([
      {
        title: task.title,
        notes: 'النسخة العربية أولًا',
        areaId: WORK_ID,
        subCategoryId: task.subCategoryId,
        thisWeek: true,
        isGoal: true,
      },
    ])
    expect(calls.updates[0]).toEqual({ id: 'created-1', body: { done: true } })
  })

  it('shows a skeleton while the areas load', async () => {
    server.use(http.get(url('/areas/list'), () => new Promise<never>(() => {})))
    await renderWithRouter(<Editor />)

    expect(
      within(await screen.findByRole('dialog')).getByLabelText('جارٍ التنفيذ…'),
    ).toHaveAttribute('aria-busy', 'true')
  })

  it('shows the catalogue message and retries when the areas fail to load', async () => {
    let fail = true
    server.use(
      http.get(url('/areas/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: areasFixture() }),
      ),
    )
    const user = userEvent.setup()
    await renderWithRouter(<Editor />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('ليست لديك صلاحية لهذا الإجراء.')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )

    expect(await screen.findByLabelText('العنوان')).toBeVisible()
  })

  it('explains that a task needs an area when there is none', async () => {
    mockApi([])
    await renderWithRouter(<Editor />)

    expect(await screen.findByText('لا مجالات بعد')).toBeVisible()
    expect(
      screen.getByText('أنشئ مجالًا في خطة الأسبوع، ثم أضف مهامه.'),
    ).toBeVisible()
  })
})
