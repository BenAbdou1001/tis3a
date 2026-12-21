import { useId, useState } from 'react'
import { Segmented } from '@/shared/components/common/Segmented'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { t } from '@/shared/i18n/t'
import { setThemeMode } from '@/shared/lib/theme'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { modeToTheme, themeToMode } from '../api/mappers'
import { useRenameAccount, useSaveSettings } from '../api/mutations'
import { themeOptions } from '../lib/options'
import type { SettingsView } from '../types'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

interface AccountRowProps {
  settings: SettingsView
  /** Signing out belongs to auth: the route passes it in. */
  onSignOut?: () => void
  signingOut?: boolean
}

/** Name (editable), email, how the user signs in, the theme (applied here at once, saved with the account), sign out. */
export function AccountRow({
  settings,
  onSignOut,
  signingOut,
}: AccountRowProps) {
  const mode = useThemeMode()
  const save = useSaveSettings()
  const rename = useRenameAccount()
  const nameId = useId()
  const nameErrorId = useId()
  const [name, setName] = useState(settings.name)
  const trimmed = name.trim()
  const methods = [
    settings.hasGoogle ? t('settings.account.google') : null,
    settings.hasPassword ? t('settings.account.password') : null,
  ].filter(Boolean)

  return (
    <SettingsRow title={t('settings.account.title')}>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          rename.mutate(trimmed)
        }}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Label htmlFor={nameId}>{t('settings.account.name')}</Label>
          <Input
            id={nameId}
            className="h-11"
            maxLength={80}
            autoComplete="name"
            aria-invalid={rename.isError}
            aria-describedby={rename.isError ? nameErrorId : undefined}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <Button
          type="submit"
          variant="outline"
          className="h-11"
          disabled={rename.isPending || !trimmed || trimmed === settings.name}
        >
          {rename.isPending
            ? t('common.pending')
            : t('settings.account.saveName')}
        </Button>
      </form>
      {rename.isError ? (
        <div id={nameErrorId}>
          <SaveError error={rename.error} />
        </div>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-2">
          <bdi dir="ltr" className="min-w-0 text-sm break-all text-foreground">
            {settings.email}
          </bdi>
          {settings.emailVerified ? (
            <Badge variant="secondary">{t('settings.account.verified')}</Badge>
          ) : null}
        </p>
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
      {onSignOut ? (
        <Button
          type="button"
          variant="outline"
          className="h-11 self-start"
          disabled={signingOut}
          onClick={onSignOut}
        >
          {signingOut ? t('common.pending') : t('settings.account.signOut')}
        </Button>
      ) : null}
    </SettingsRow>
  )
}
