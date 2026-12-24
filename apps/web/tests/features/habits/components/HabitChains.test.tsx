import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { HabitDto } from '@tis3a/contracts'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { HabitChains } from '@/features/habits'
import { useFetchAdapter } from '../../../mocks/api-adapter'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { errorFixture } from '../../../mocks/fixtures/auth'
import { habitFixture } from '../../../mocks/fixtures/weeks'
import { apiUrl } from '../../../mocks/handlers'
import { renderWithRouter } from '../../../mocks/render-with-router'
import { server } from '../../../mocks/server'

const url = (path: string) => `${apiUrl}/v1${path}`

const mockList = (list: () => HabitDto[]) =>
  server.use(
    http.get(url('/habits/list'), () => HttpResponse.json({ data: list() })),
  )

const render = () => renderWithRouter(<HabitChains today="2026-12-16" />)

describe('HabitChains', () => {
  useFetchAdapter()
  beforeEach(stubBrowserGlobals)
  afterEach(restoreBrowserGlobals)

  it('names every day of the chain, and only today can be ticked', async () => {
    mockList(() => [habitFixture()])
    await render()
    expect(await screen.findByText('الاثنين: أُنجزت')).toBeInTheDocument()
    expect(screen.getByText('الثلاثاء: أُنجزت متأخرة')).toBeInTheDocument()
    expect(screen.getByText('الخميس: لم يأتِ بعد')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(1)
  })

  it('ticks today, and takes it back', async () => {
    const user = userEvent.setup()
    const calls: string[] = []
    let done = false
    const habit = () => {
      const base = habitFixture()
      return {
        ...base,
        week: base.week.map((day) =>
          day.state === 'today' && done
            ? { ...day, state: 'done' as const }
            : day,
        ),
      }
    }
    mockList(() => [habit()])
    server.use(
      http.post(url('/habits/check/:id'), () => {
        calls.push('check')
        done = true
        return HttpResponse.json({ data: habit() })
      }),
      http.delete(url('/habits/check/:id'), () => {
        calls.push('undo')
        done = false
        return HttpResponse.json({ data: habit() })
      }),
    )
    await render()
    const name = 'إنجاز قراءة القرآن اليوم'
    await user.click(await screen.findByRole('button', { name }))
    await user.click(await screen.findByRole('button', { name, pressed: true }))
    await waitFor(() => expect(calls).toEqual(['check', 'undo']))
  })

  it('says what a habit is for when there is none', async () => {
    mockList(() => [])
    await render()
    expect(
      await screen.findByText('تابع عادة صغيرة كل يوم، وسترى سلسلتها هنا.'),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'إضافة عادة' })).toBeVisible()
  })

  it('shows a failed load with a retry', async () => {
    const user = userEvent.setup()
    let fail = true
    server.use(
      http.get(url('/habits/list'), () =>
        fail
          ? HttpResponse.json(errorFixture('app', 'forbidden'), { status: 403 })
          : HttpResponse.json({ data: [habitFixture()] }),
      ),
    )
    await render()
    const alert = await screen.findByRole('alert')
    fail = false
    await user.click(
      within(alert).getByRole('button', { name: 'إعادة المحاولة' }),
    )
    expect(await screen.findByText('قراءة القرآن')).toBeVisible()
  })
})
