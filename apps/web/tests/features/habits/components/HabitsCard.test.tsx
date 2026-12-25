import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { HabitDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HabitsCard } from '@/features/habits'
import type { HabitRow } from '@/features/habits'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'
import { habitFixture } from '../../../mocks/fixtures/weeks'

const url = (path: string) => `${apiUrl}/v1${path}`

const row = (overrides: Partial<HabitRow>): HabitRow => ({
  id: 'h1',
  name: 'قراءة القرآن',
  swatch: 'forest',
  start: 390,
  end: 420,
  status: 'upcoming',
  ...overrides,
})

/** The card as Today renders it: from the cached Today, refreshed after each check. */
function mockCheck(answer: Partial<HabitDto>) {
  const calls: string[] = []
  server.use(
    http.post(url('/habits/check/:id'), ({ params }) => {
      calls.push(`check ${String(params.id)}`)
      return HttpResponse.json({ data: habitFixture({ id: 'h1', ...answer }) })
    }),
    http.delete(url('/habits/check/:id'), ({ params }) => {
      calls.push(`undo ${String(params.id)}`)
      return HttpResponse.json({ data: habitFixture({ id: 'h1', ...answer }) })
    }),
  )
  return calls
}

describe('HabitsCard', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('leaves a habit that begins tomorrow out of the count, never as missed', async () => {
    await renderWithRouter(
      <HabitsCard
        habits={[
          row({ id: 'a', status: 'done' }),
          row({ id: 'b', name: 'القرآن', status: 'tomorrow' }),
        ]}
      />,
    )
    expect(screen.getByText('1 من 1')).toBeInTheDocument()
    expect(screen.getByText('تبدأ غدًا')).toBeInTheDocument()
    expect(screen.queryByText(/فات وقتها/)).toBeNull()
  })

  it('counts the done habits and lists the missed ones first with their line', async () => {
    await renderWithRouter(
      <HabitsCard
        habits={[
          row({ id: 'a', name: 'رياضة', status: 'done' }),
          row({ id: 'b', name: 'قراءة', status: 'now', end: 1350 }),
          row({ id: 'c', name: 'القرآن', status: 'missed' }),
          row({ id: 'd', name: 'مشي', status: 'late' }),
          row({ id: 'e', name: 'تدوين', status: 'upcoming', start: 1300 }),
        ]}
      />,
    )
    expect(screen.getByText('2 من 5')).toBeVisible()
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('القرآن')
    expect(items[0]).toHaveTextContent('فات وقتها 06:30 · أنجزها اليوم')
    expect(screen.getByText('أُنجزت متأخرة')).toBeVisible()
    expect(screen.getByText('الآن · حتى 22:30')).toBeVisible()
    expect(screen.getByText('21:40')).toBeVisible()
  })

  it('has nothing to open in a row: only its check', async () => {
    await renderWithRouter(<HabitsCard habits={[row({})]} />)
    expect(
      within(screen.getByRole('listitem')).queryByRole('button'),
    ).toBeNull()
  })

  it('checks a habit past its window and keeps it checkable, then undoes it', async () => {
    const user = userEvent.setup()
    const calls = mockCheck({ status: 'late' })
    await renderWithRouter(<HabitsCard habits={[row({ status: 'missed' })]} />)
    const check = screen.getByRole('checkbox', {
      name: 'قراءة القرآن في 06:30',
    })
    expect(check).not.toBeChecked()
    await user.click(check)
    await waitFor(() => expect(calls).toEqual(['check h1']))
  })

  it('undoes a check from the same control', async () => {
    const user = userEvent.setup()
    const calls = mockCheck({ status: 'missed' })
    await renderWithRouter(<HabitsCard habits={[row({ status: 'late' })]} />)
    const check = screen.getByRole('checkbox', {
      name: 'قراءة القرآن في 06:30',
    })
    expect(check).toBeChecked()
    await user.click(check)
    await waitFor(() => expect(calls).toEqual(['undo h1']))
  })

  it('offers to add a first habit when there is none', async () => {
    const user = userEvent.setup()
    await renderWithRouter(<HabitsCard habits={[]} />)
    expect(screen.getByText('لا عادات بعد')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'إضافة عادة' }))
    expect(
      await screen.findByRole('dialog', { name: 'عادة جديدة' }),
    ).toBeVisible()
  })
})
