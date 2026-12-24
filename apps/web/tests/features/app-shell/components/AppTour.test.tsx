import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppTour } from '@/features/app-shell'
import { useTourStore } from '@/shared/stores/tour-store'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderAppShell } from '../../../mocks/render-app-shell'

// The top bar is the real one; the controls of the pages stand in the timer's slot.
const render = (path = '/today') =>
  renderAppShell(
    path,
    <>
      <button type="button" data-tour="areas">
        مجال
      </button>
      <button type="button" data-tour="period">
        فترة
      </button>
      <AppTour />
    </>,
  )
const step = () => useTourStore.getState().step

beforeEach(() => {
  stubBrowserGlobals()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  act(() => {
    useTourStore.setState({ step: null })
  })
  restoreBrowserGlobals()
})

describe('AppTour', () => {
  it('shows nothing until onboarding starts it', async () => {
    await render()
    expect(await screen.findByRole('link', { name: 'اليوم' })).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('goes from control to control, and a step ends when its page opens', async () => {
    useTourStore.setState({ step: 0 })
    const { router } = await render()
    const next = async () =>
      userEvent.click(await screen.findByRole('button', { name: 'التالي' }))

    expect(
      await screen.findByRole('dialog', { name: 'ابدأ من مجال' }),
    ).toBeVisible()
    await next()
    await screen.findByRole('dialog', { name: 'يومك بين الصلوات' })
    // The control itself stays usable, and trying it does not end the tour.
    await userEvent.click(screen.getByRole('button', { name: 'فترة' }))
    expect(step()).toBe(1)
    await next()
    await screen.findByRole('dialog', { name: 'أضف مهمة من أي صفحة' })
    await next()
    await screen.findByRole('dialog', { name: 'أسبوعك كلّه' })
    await userEvent.click(screen.getByRole('link', { name: 'الأسبوع' }))
    await waitFor(() => expect(step()).toBe(4))
    expect(router.state.location.pathname).toBe('/week')
    // The nine points are not on this page yet: the tour waits, out of the way.
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    act(() => {
      useTourStore.setState({ step: 5 })
    })
    await userEvent.click(
      await screen.findByRole('button', { name: 'إنهاء الجولة' }),
    )
    expect(step()).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('steps aside while something is open, and comes back after', async () => {
    useTourStore.setState({ step: 0 })
    await render()
    await screen.findByRole('dialog', { name: 'ابدأ من مجال' })
    await userEvent.click(screen.getByRole('button', { name: 'قائمة الحساب' }))
    await screen.findByRole('menu')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await userEvent.keyboard('{Escape}')
    expect(
      await screen.findByRole('dialog', { name: 'ابدأ من مجال' }),
    ).toBeVisible()
  })

  it.each([
    [
      'the skip button',
      async () =>
        userEvent.click(
          await screen.findByRole('button', { name: 'تخطّي الجولة' }),
        ),
    ],
    [
      'Escape',
      async () => {
        await screen.findByRole('dialog')
        await userEvent.keyboard('{Escape}')
      },
    ],
  ])('ends with %s', async (_, leave) => {
    useTourStore.setState({ step: 0 })
    await render()
    await leave()
    await waitFor(() => expect(step()).toBeNull())
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.getElementById('main-content')).toHaveFocus()
  })
})
