import { useId, useState } from 'react'
import { ACCOUNT_DELETE_CONFIRMATION } from '@tis3a/contracts'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { errorMessage, t } from '@/shared/i18n/t'
import { useDeleteAccount, useExportData } from '../api/mutations'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

/** Your data: export as JSON or CSV, and delete the account behind a typed phrase. */
export function DataRow() {
  const exportData = useExportData()
  const remove = useDeleteAccount()
  const phraseId = useId()
  const [open, setOpen] = useState(false)
  const [phrase, setPhrase] = useState('')

  return (
    <SettingsRow title={t('settings.data.title')}>
      <SettingsItem label={t('settings.data.export')}>
        <div className="flex flex-wrap gap-2">
          {(['json', 'csv'] as const).map((format) => (
            <Button
              key={format}
              type="button"
              variant="outline"
              className="h-11"
              disabled={exportData.isPending}
              aria-busy={
                exportData.isPending && exportData.variables === format
              }
              onClick={() => exportData.mutate(format)}
            >
              {exportData.isPending && exportData.variables === format
                ? t('common.pending')
                : t(
                    format === 'json'
                      ? 'settings.data.exportJson'
                      : 'settings.data.exportCsv',
                  )}
            </Button>
          ))}
        </div>
        {exportData.isError ? (
          <div className="mt-2 flex flex-col items-start gap-2">
            <SaveError error={exportData.error} />
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => exportData.mutate(exportData.variables)}
            >
              {t('common.retry')}
            </Button>
          </div>
        ) : null}
      </SettingsItem>
      <SettingsItem
        label={t('settings.data.delete')}
        description={t('settings.data.deleteHint')}
      >
        <Button
          type="button"
          variant="outline"
          className="h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            setPhrase('')
            remove.reset()
            setOpen(true)
          }}
        >
          {t('settings.data.deleteButton')}
        </Button>
      </SettingsItem>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('settings.data.deleteTitle')}
        description={t('settings.data.deleteDescription')}
        confirmLabel={t('settings.data.deleteConfirm')}
        confirmDisabled={phrase.trim() !== ACCOUNT_DELETE_CONFIRMATION}
        isPending={remove.isPending}
        error={remove.isError ? errorMessage(remove.error) : undefined}
        onConfirm={() => remove.mutate(phrase.trim())}
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor={phraseId}>
            {t('settings.data.deletePhrase', {
              phrase: ACCOUNT_DELETE_CONFIRMATION,
            })}
          </Label>
          <Input
            id={phraseId}
            className="h-11"
            autoComplete="off"
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
          />
        </div>
      </ConfirmDialog>
    </SettingsRow>
  )
}
