import { useId, useState } from 'react'
import { ACCOUNT_DELETE_CONFIRMATION } from '@tis3a/contracts'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { errorMessage, t } from '@/shared/i18n/t'
import {
  useDeleteAccount,
  useExportData,
  useStartFresh,
} from '../api/mutations'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

/** Your data: export as JSON or CSV; start fresh, or delete the account, behind a typed phrase. */
export function DataRow() {
  const exportData = useExportData()
  const startFresh = useStartFresh()
  const deleteAccount = useDeleteAccount()
  const phraseId = useId()
  const [open, setOpen] = useState(false)
  const [action, setAction] = useState<'fresh' | 'delete'>('fresh')
  const [phrase, setPhrase] = useState('')

  const run = action === 'fresh' ? startFresh : deleteAccount
  const ask = (next: typeof action) => {
    setAction(next)
    setPhrase('')
    startFresh.reset()
    deleteAccount.reset()
    setOpen(true)
  }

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
        label={t('settings.data.fresh')}
        description={t('settings.data.freshHint')}
      >
        <Button
          type="button"
          variant="outline"
          className="h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => ask('fresh')}
        >
          {t('settings.data.freshButton')}
        </Button>
      </SettingsItem>
      <SettingsItem
        label={t('settings.data.delete')}
        description={t('settings.data.deleteHint')}
      >
        <Button
          type="button"
          variant="outline"
          className="h-11 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => ask('delete')}
        >
          {t('settings.data.deleteButton')}
        </Button>
      </SettingsItem>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t(`settings.data.${action}Title`)}
        description={t(`settings.data.${action}Description`)}
        confirmLabel={t(`settings.data.${action}Confirm`)}
        confirmDisabled={phrase.trim() !== ACCOUNT_DELETE_CONFIRMATION}
        // The page is on its way out: a second press would find nothing to delete.
        isPending={run.isPending || startFresh.isSuccess}
        error={run.isError ? errorMessage(run.error) : undefined}
        onConfirm={() => run.mutate(phrase.trim())}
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
