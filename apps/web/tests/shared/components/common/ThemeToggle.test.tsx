import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from '@/shared/components/common/ThemeToggle'
import { t } from '@/shared/i18n/t'

const NAMES = {
  light: t('shell.theme.light'),
  dark: t('shell.theme.dark'),
  auto: t('shell.theme.auto'),
}
const label = (current: keyof typeof NAMES, next: keyof typeof NAMES) =>
  t('shell.theme.toggle', { current: NAMES[current], next: NAMES[next] })

// An in-memory Storage: newer Node versions ship their own global localStorage, which hides jsdom's.
function memoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'clear'> {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    clear: () => values.clear(),
  }
}

// The only button on screen.
const themeButton = () => screen.getByRole('button')

describe('ThemeToggle', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.documentElement.classList.remove('dark')
  })

  it('starts on System and says what the next press does', () => {
    render(<ThemeToggle />)

    expect(themeButton()).toHaveAccessibleName(label('auto', 'light'))
  })

  it('cycles Light, Dark, then back to System, remembering each choice', async () => {
    render(<ThemeToggle />)

    await userEvent.click(themeButton())
    expect(window.localStorage.getItem('theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    await userEvent.click(themeButton())
    expect(window.localStorage.getItem('theme')).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    await userEvent.click(themeButton())
    expect(window.localStorage.getItem('theme')).toBe('auto')
    // System follows the device, which prefers light here.
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(themeButton()).toHaveAccessibleName(label('auto', 'light'))
  })

  it('shows a stored choice', () => {
    window.localStorage.setItem('theme', 'dark')
    render(<ThemeToggle />)

    expect(themeButton()).toHaveAccessibleName(label('dark', 'auto'))
  })
})
