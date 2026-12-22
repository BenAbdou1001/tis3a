import { useId, useState } from 'react'
import { Segmented } from '@/shared/components/common/Segmented'
import { UserAvatar } from '@/shared/components/common/UserAvatar'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
import { setThemeMode } from '@/shared/lib/theme'
import { useThemeMode } from '@/shared/hooks/use-theme-mode'
import { modeToTheme, themeToMode } from '../api/mappers'
import { useRenameAccount, useSaveSettings } from '../api/mutations'
import { themeOptions } from '../lib/options'
import type { SettingsView } from '../types'
import { AvatarControls } from './AvatarControls'
import { SaveError } from './SaveError'
import { SettingsItem } from './SettingsItem'
import { SettingsRow } from './SettingsRow'

interface AccountRowProps {
  settings: SettingsView
  /** Signing out belongs to auth: the route passes it in. */
  onSignOut?: () => void
  signingOut?: boolean
}

/** Picture and name (editable), email, how the user signs in, the theme (applied here at once, saved with the account), sign out. */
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
    <SettingsRow id="account" title={t('settings.account.title')}>
      <div className="flex items-center gap-4 px-5 py-5">
        <UserAvatar
          name={settings.name}
          src={settings.avatarUrl}
          className="size-14 text-xl"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="flex flex-wrap items-center gap-2">
            {/* An address keeps its case and reads left to right. */}
            <bdi
              dir="ltr"
              className="min-w-0 text-sm font-medium break-all text-foreground"
            >
              {settings.email}
            </bdi>
            {settings.emailVerified ? (
              <Badge variant="secondary">
                {t('settings.account.verified')}
              </Badge>
            ) : null}
          </p>
          <p className="text-sm text-muted-foreground">
            {t('settings.account.signIn', {
              methods: methods.join(t('common.listSeparator')),
            })}
          </p>
        </div>
      </div>
      <SettingsItem label={t('settings.account.photo')}>
        <AvatarControls hasPicture={settings.avatarUrl !== null} />
      </SettingsItem>
      <SettingsItem label={t('settings.account.name')} htmlFor={nameId}>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            rename.mutate(trimmed)
          }}
        >
          <Input
            id={nameId}
            className="h-11 min-w-0 flex-1 sm:w-56"
            maxLength={80}
            autoComplete="name"
            aria-invalid={rename.isError}
            aria-describedby={rename.isError ? nameErrorId : undefined}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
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
          <div id={nameErrorId} className="mt-2">
            <SaveError error={rename.error} />
          </div>
        ) : null}
      </SettingsItem>
      <SettingsItem label={t('settings.account.theme')}>
        <Segmented
          className="w-full sm:w-72"
          label={t('settings.account.theme')}
          options={themeOptions()}
          value={modeToTheme(mode)}
          onValueChange={(theme) => {
            setThemeMode(themeToMode(theme))
            save.mutate({ theme })
          }}
        />
        {save.isError ? (
          <div className="mt-2">
            <SaveError error={save.error} />
          </div>
        ) : null}
      </SettingsItem>
      {onSignOut ? (
        <div className="px-5 py-4">
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={signingOut}
            onClick={onSignOut}
          >
            {signingOut ? t('common.pending') : t('settings.account.signOut')}
          </Button>
        </div>
      ) : null}
    </SettingsRow>
  )
}
