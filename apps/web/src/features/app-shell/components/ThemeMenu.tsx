import { Monitor, Moon, Sun } from 'lucide-react'
import { ThemePicture } from '@/shared/components/common/ThemePicture'
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/shared/components/ui/dropdown-menu'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { t } from '@/shared/i18n/t'
import { setThemeMode } from '@/shared/lib/theme'
import type { ThemeMode } from '@/shared/lib/theme'
import { ExpandingRow } from './ExpandingRow'

const THEMES = ['light', 'dark', 'auto'] as const satisfies readonly ThemeMode[]
const ICONS = { light: Sun, dark: Moon, auto: Monitor }

/** The row of the current theme; it opens a picture of each theme under it, inside the menu. */
export function ThemeMenu() {
  const theme = useThemeMode()
  return (
    <ExpandingRow
      icon={ICONS[theme]}
      label={t('shell.theme.label')}
      value={t(`shell.theme.${theme}`)}
    >
      <DropdownMenuRadioGroup
        aria-label={t('shell.theme.label')}
        value={theme}
        onValueChange={(mode) => setThemeMode(mode as ThemeMode)}
        className="grid grid-cols-3 gap-1 px-1 pt-1 pb-3"
      >
        {THEMES.map((mode) => (
          <DropdownMenuRadioItem
            key={mode}
            value={mode}
            // The menu stays open, so the themes can be compared.
            onSelect={(event) => event.preventDefault()}
            // The ring marks the choice, in place of the primitive's dot (its first child).
            className="group flex-col justify-start rounded-xl p-2 text-center text-xs text-muted-foreground focus:bg-background focus:text-foreground data-[state=checked]:font-medium data-[state=checked]:text-foreground [&>span:first-child]:hidden"
          >
            <span
              aria-hidden="true"
              className="relative block h-16 w-full overflow-hidden rounded-lg border ring-offset-2 ring-offset-popover group-data-[state=checked]:ring-2 group-data-[state=checked]:ring-primary"
            >
              <ThemePicture mode={mode} />
            </span>
            {t(`shell.theme.${mode}`)}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </ExpandingRow>
  )
}
