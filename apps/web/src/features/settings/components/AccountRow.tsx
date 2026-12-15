import { Segmented } from '@/shared/components/common/Segmented'
import { t } from '@/shared/i18n/t'
import { setThemeMode } from '@/shared/lib/theme'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { modeToTheme, themeToMode } from '../api/mappers'
import { useSaveSettings } from '../api/mutations'
import { themeOptions } from '../lib/options'
import type { SettingsView } from '../types'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

/** Name, email, how the user signs in, and the theme (applied here at once, saved with the account). */
export function AccountRow({ settings }: { settings: SettingsView }) {
  const mode = useThemeMode()
  const save = useSaveSettings()
  const methods = [
    settings.hasGoogle ? t('settings.account.google') : null,
    settings.hasPassword ? t('settings.account.password') : null,
  ].filter(Boolean)

  return (
    <SettingsRow title={t('settings.account.title')}>
      <div className="flex flex-col gap-1">
        <p className="text-sm text-foreground">{settings.name}</p>
        <bdi dir="ltr" className="text-sm text-foreground">
          {settings.email}
        </bdi>
        <p className="text-xs text-muted-foreground">
          {t('settings.account.signIn', {
            methods: methods.join(t('common.listSeparator')),
          })}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Segmented
          label={t('settings.account.theme')}
          options={themeOptions()}
          value={modeToTheme(mode)}
          onValueChange={(theme) => {
            setThemeMode(themeToMode(theme))
            save.mutate({ theme })
          }}
        />
        {save.isError ? <SaveError error={save.error} /> : null}
      </div>
    </SettingsRow>
  )
}
