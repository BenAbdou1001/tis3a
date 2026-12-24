import type { ThemeMode } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'

interface ThemePictureProps {
  mode: ThemeMode
}

/** The app in small, in its own theme's colours: a title, a card and the lapis dot. The device's theme is half of each. */
export function ThemePicture({ mode }: ThemePictureProps) {
  if (mode === 'auto') {
    return (
      <>
        <ThemePicture mode="light" />
        <span className="absolute inset-0 [clip-path:inset(0_50%_0_0)]">
          <ThemePicture mode="dark" />
        </span>
      </>
    )
  }
  return (
    <span
      className={cn(
        'absolute inset-0 bg-background',
        mode === 'dark' ? 'theme-dark' : 'theme-light',
      )}
    >
      <span className="absolute start-2.5 top-2.5 h-1.5 w-7 rounded-full bg-foreground" />
      <span className="absolute inset-x-2.5 top-7 bottom-0 rounded-t-lg border border-b-0 bg-card" />
      <span className="absolute start-5 bottom-3 size-3 rounded-full bg-primary" />
    </span>
  )
}
