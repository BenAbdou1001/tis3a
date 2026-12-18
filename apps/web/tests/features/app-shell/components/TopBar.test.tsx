import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderAppShell } from '../../../mocks/render-app-shell'
import { useQuickAddStore } from '@/shared/stores/quick-add-store'

// The account menu reads the theme (storage and matchMedia).
beforeEach(stubBrowserGlobals)
afterEach(restoreBrowserGlobals)

describe('top bar', () => {
  it('shows exactly Today, Week and Insights, the current one marked', async () => {
    await renderAppShell('/week')

    const tabs = within(
      await screen.findByRole('navigation', { name: 'التنقّل الرئيسي' }),
    ).getAllByRole('link')
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'اليوم',
      'الأسبوع',
      'رؤى',
    ])
    expect(tabs.map((tab) => tab.getAttribute('aria-current'))).toEqual([
      null,
      'page',
      null,
    ])
  })

  it('keeps every tab named by its label and shrinks inactive ones to the icon on phones', async () => {
    await renderAppShell('/today')

    const today = await screen.findByRole('link', { name: 'اليوم' })
    const week = screen.getByRole('link', { name: 'الأسبوع' })
    expect(screen.getByRole('link', { name: 'رؤى' })).toBeVisible()
    // Inactive: label hidden visually below 640 px; active: only below 380 px.
    expect(week.querySelector('span')).toHaveClass('sr-only', 'sm:not-sr-only')
    expect(today.querySelector('span')).toHaveClass('max-[380px]:sr-only')
    expect(today.querySelector('span')).not.toHaveClass('sr-only')
  })

  it('tabs from the lockup through the tabs and quick add to the account', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today', <button type="button">جلسة جارية</button>)
    await screen.findByRole('link', { name: 'اليوم' })

    const order = [
      'تسعة، الانتقال إلى اليوم',
      'اليوم',
      'الأسبوع',
      'رؤى',
      'جلسة جارية',
      'إضافة مهمة',
      'قائمة الحساب',
    ]
    for (const name of order) {
      await user.tab()
      const focused = document.activeElement as HTMLElement
      expect(focused).toHaveAccessibleName(name)
    }
  })

  it('opens quick add from the plus button', async () => {
    const user = userEvent.setup()
    useQuickAddStore.setState({ open: false })
    await renderAppShell('/today')

    await user.click(await screen.findByRole('button', { name: 'إضافة مهمة' }))

    expect(useQuickAddStore.getState().open).toBe(true)
  })

  it('reaches Settings only through the account menu', async () => {
    const user = userEvent.setup()
    const { router } = await renderAppShell('/today')

    expect(screen.queryByRole('link', { name: 'الإعدادات' })).toBeNull()
    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: 'الإعدادات' }))

    expect(router.state.location.pathname).toBe('/settings')
  })

  it('goes to Today from the lockup', async () => {
    const user = userEvent.setup()
    const { router } = await renderAppShell('/insights')

    await user.click(
      await screen.findByRole('link', { name: 'تسعة، الانتقال إلى اليوم' }),
    )

    expect(router.state.location.pathname).toBe('/today')
  })
})

describe('placeholder pages', () => {
  it('shows the page title and an empty state', async () => {
    await renderAppShell('/insights')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'رؤى' }),
    ).toBeVisible()
    expect(screen.getByText('لا شيء هنا بعد')).toBeVisible()
  })
})
