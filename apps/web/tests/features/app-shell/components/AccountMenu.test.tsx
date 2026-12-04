import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  restoreBrowserGlobals,
  stubBrowserGlobals,
} from '../../../mocks/browser-globals'
import { renderAppShell } from '../../../mocks/render-app-shell'

describe('account menu', () => {
  beforeEach(stubBrowserGlobals)
  afterEach(() => {
    restoreBrowserGlobals()
    document.documentElement.classList.remove('dark')
  })

  it('opens right-to-left', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )

    expect(await screen.findByRole('menu')).toHaveAttribute('dir', 'rtl')
  })

  it('marks System as the current theme at first', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )

    expect(
      screen.getByRole('menuitem', { name: 'حسب الجهاز' }),
    ).toHaveAttribute('aria-current', 'true')
  })

  it('switches to dark, remembers it and marks it current', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: 'داكن' }))

    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem('theme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: 'قائمة الحساب' }))
    expect(screen.getByRole('menuitem', { name: 'داكن' })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('switches back to light', async () => {
    const user = userEvent.setup()
    await renderAppShell('/today')

    await user.click(
      await screen.findByRole('button', { name: 'قائمة الحساب' }),
    )
    await user.click(await screen.findByRole('menuitem', { name: 'داكن' }))
    await user.click(screen.getByRole('button', { name: 'قائمة الحساب' }))
    await user.click(await screen.findByRole('menuitem', { name: 'فاتح' }))

    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem('theme')).toBe('light')
  })
})
