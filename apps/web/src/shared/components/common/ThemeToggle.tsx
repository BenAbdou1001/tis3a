import { Moon, Sun, SunMoon } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { setThemeMode } from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'

// One button, three modes: each press moves to the next, so System stays reachable without a menu.
const NEXT: Record<ThemeMode, ThemeMode> = {
  light: 'dark',
  dark: 'auto',
  auto: 'light',
}

const LABEL = {
  light: 'shell.theme.light',
  dark: 'shell.theme.dark',
  auto: 'shell.theme.auto',
} as const satisfies Record<ThemeMode, string>

const ICON: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  auto: SunMoon,
}

export function ThemeToggle() {
  const mode = useThemeMode()

  const next = NEXT[mode]
  const Icon = ICON[mode]
  const label = t('shell.theme.toggle', {
    current: t(LABEL[mode]),
    next: t(LABEL[next]),
  })

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={(event) => setThemeMode(next, event.currentTarget)}
      title={label}
      aria-label={label}
      className="min-h-11 min-w-11"
    >
      <Icon key={mode} aria-hidden="true" className="icon-swap" />
    </Button>
  )
}
