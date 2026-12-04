import { Moon, Sun, SunMoon } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { setThemeMode } from '@/shared/lib/theme'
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
  const mode = useThemeMode()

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
