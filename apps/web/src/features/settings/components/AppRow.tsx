import { THEMES } from '@tis3a/contracts'
import type { Theme } from '@tis3a/contracts'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { Segmented } from '@/shared/components/common/Segmented'
import { ThemePicture } from '@/shared/components/common/ThemePicture'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { LANGUAGE_NAMES } from '@/shared/i18n/ar'
import { t } from '@/shared/i18n/t'
import { LOCALES, getLocale, setLocale } from '@/shared/lib/locale'
import { setThemeMode } from '@/shared/lib/theme'
import { modeToTheme, themeToMode } from '../api/mappers'
import { useSaveSettings } from '../api/mutations'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

/** The theme (applied here at once, saved with the account) and the language (kept on this device). */
export function AppRow() {
  const mode = useThemeMode()
  const save = useSaveSettings()
  return (
    <SettingsRow title={t('settings.app.title')}>
      <SettingsItem stacked label={t('settings.account.theme')}>
        <ToggleGroup
          type="single"
          spacing={3}
          aria-label={t('settings.account.theme')}
          className="grid w-full grid-cols-3"
          value={modeToTheme(mode)}
          // Empty when the picked theme is pressed again: it stays.
          onValueChange={(theme) => {
            if (theme) {
              setThemeMode(themeToMode(theme as Theme))
              save.mutate({ theme: theme as Theme })
            }
          }}
        >
          {THEMES.map((theme) => (
            <ToggleGroupItem
              key={theme}
              value={theme}
              className="group h-auto flex-col gap-2 rounded-xl p-1 text-xs whitespace-normal text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-transparent data-[state=on]:text-foreground"
            >
              <span
                aria-hidden="true"
                className="relative block h-20 w-full overflow-hidden rounded-lg border ring-offset-2 ring-offset-card group-data-[state=on]:ring-2 group-data-[state=on]:ring-primary"
              >
                <ThemePicture mode={themeToMode(theme)} />
              </span>
              {t(`settings.account.themes.${theme}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {save.isError ? (
          <div className="mt-2">
            <SaveError error={save.error} />
          </div>
        ) : null}
      </SettingsItem>
      <SettingsItem label={t('shell.language.label')}>
        <Segmented
          className="w-full sm:w-56"
          label={t('shell.language.label')}
          options={LOCALES.map((value) => ({
            value,
            label: LANGUAGE_NAMES[value],
          }))}
          value={getLocale()}
          onValueChange={setLocale}
        />
      </SettingsItem>
    </SettingsRow>
  )
}
