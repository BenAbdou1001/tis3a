import { useEffect, useSyncExternalStore } from 'react'
import { Moon, Sun, SunMoon } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import {
  applyThemeMode,
  getServerMode,
  getStoredMode,
  setThemeMode,
  subscribeToThemeMode,
} from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'

// One button, three modes: each press moves to the next, so System stays reachable without a menu.
const NEXT: Record<ThemeMode, ThemeMode> = {
  light: 'dark',
  dark: 'auto',
  auto: 'light',
}

const LABEL: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  auto: 'System',
}

const ICON: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  auto: SunMoon,
}

export function ThemeToggle() {
  const mode = useSyncExternalStore(
    subscribeToThemeMode,
    getStoredMode,
    getServerMode,
  )

  useEffect(() => {
    if (mode !== 'auto') {
      return
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyThemeMode('auto')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  const next = NEXT[mode]
  const Icon = ICON[mode]
  const label = `Theme: ${LABEL[mode]}. Switch to ${LABEL[next]}`

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setThemeMode(next)}
      title={label}
      aria-label={label}
      className="min-h-11 min-w-11"
    >
      <Icon aria-hidden="true" />
    </Button>
  )
}
