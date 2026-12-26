import { useState } from 'react'
import { PRAYERS, PRAYER_OFFSET_MAX } from '@tis3a/contracts'
import type { Prayer } from '@tis3a/contracts'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Stepper } from '@/shared/components/common/Stepper'
import { Button } from '@/shared/components/ui/button'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { t } from '@/shared/i18n/t'
import { hm, localDateIn } from '@/shared/lib/date'
import { useSaveSettings } from '../api/mutations'
import { useTodayDay } from '../api/queries'
import type { SettingsView } from '../types'
import { SaveError } from './SaveError'

const DAY = 1440

interface PrayerOffsetsDialogProps {
  settings: SettingsView
  onClose: () => void
}

/** Moves each prayer by a few minutes; the time beside it is today's, as it would be: what the user reads at the mosque. */
export function PrayerOffsetsDialog({
  settings,
  onClose,
}: PrayerOffsetsDialogProps) {
  const saved = settings.prayerOffsets
  const [offsets, setOffsets] = useState(saved)
  const day = useTodayDay(
    settings.timezone ? localDateIn(settings.timezone) : null,
  )
  const save = useSaveSettings()
  const dirty = PRAYERS.some((prayer) => offsets[prayer] !== saved[prayer])
  const guard = useDirtyGuard(dirty, onClose)
  const timeOf = (prayer: Prayer) => {
    const time = day.data?.prayers.find(({ name }) => name === prayer)?.time
    if (!time) {
      return null
    }
    const [hours = 0, minutes = 0] = time.split(':').map(Number)
    const moved = hours * 60 + minutes - saved[prayer] + offsets[prayer]
    return hm((moved + DAY) % DAY)
  }

  return (
    <>
      <FormDialog
        title={t('settings.location.mosque')}
        description={t('settings.location.mosqueNote')}
        onOpenChange={guard.onOpenChange}
        contentProps={guard.contentProps}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            save.mutate({ prayerOffsets: offsets }, { onSuccess: onClose })
          }}
        >
          <ul className="m-0 flex list-none flex-col divide-y p-0">
            {PRAYERS.map((prayer) => (
              <li
                key={prayer}
                className="flex min-h-16 items-center justify-between gap-4 py-2"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{t(`prayers.${prayer}`)}</span>{' '}
                  <span className="font-num text-muted-foreground">
                    {timeOf(prayer)}
                  </span>
                </span>
                <Stepper
                  label={t('settings.location.mosqueMinutes', {
                    prayer: t(`prayers.${prayer}`),
                  })}
                  value={offsets[prayer]}
                  min={-PRAYER_OFFSET_MAX}
                  max={PRAYER_OFFSET_MAX}
                  onChange={(minutes) =>
                    setOffsets({ ...offsets, [prayer]: minutes })
                  }
                />
              </li>
            ))}
          </ul>
          {save.isError ? <SaveError error={save.error} /> : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={guard.requestClose}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              className="min-h-11"
              disabled={!dirty || save.isPending}
            >
              {save.isPending
                ? t('common.pending')
                : t('settings.location.mosqueSave')}
            </Button>
          </div>
        </form>
      </FormDialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
