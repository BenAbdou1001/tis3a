import { useState } from 'react'
import type { Weekday } from '@tis3a/contracts'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { Segmented } from '@/shared/components/common/Segmented'
import { Stepper } from '@/shared/components/common/Stepper'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { dayMonth, weekdayName } from '@/shared/lib/date'
import { hoursPerPoint } from '../api/mappers'
import { useSaveSettings } from '../api/mutations'
import { weekStartOptions } from '@/shared/lib/week'
import { WEEKLY_TARGET } from '../lib/options'
import type { SettingsView } from '../types'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

/** The first day of the week (saved at once) and the weekly target (set with the stepper, then saved). */
export function WeekRow({ settings }: { settings: SettingsView }) {
  const save = useSaveSettings()
  const savedHours = settings.weeklyTargetMinutes / 60
  const [hours, setHours] = useState(savedHours)
  const minutes = Math.round(hours * 60)

  return (
    <SettingsRow title={t('settings.week.title')}>
      <SettingsItem
        stacked
        label={t('settings.week.start')}
        description={
          settings.weekStartFrom === null
            ? t('settings.week.startNote')
            : t('settings.week.startFrom', {
                day: weekdayName(settings.weekStartFrom),
                date: dayMonth(settings.weekStartFrom),
              })
        }
      >
        <Segmented
          className="grid grid-cols-4 rounded-3xl lg:grid-cols-7 xl:grid-cols-4"
          label={t('settings.week.start')}
          options={weekStartOptions()}
          value={String(settings.weekStartDow)}
          onValueChange={(day) =>
            save.mutate({ weekStartDow: Number(day) as Weekday })
          }
        />
      </SettingsItem>
      <SettingsItem
        label={t('settings.week.target')}
        description={t('settings.week.perPoint', {
          hours: hoursPerPoint(minutes),
        })}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Stepper
            label={t('settings.week.target')}
            value={hours}
            min={WEEKLY_TARGET.minHours}
            max={WEEKLY_TARGET.maxHours}
            step={WEEKLY_TARGET.stepHours}
            onChange={setHours}
          />
          <Button
            type="button"
            className="h-11"
            disabled={
              save.isPending || minutes === settings.weeklyTargetMinutes
            }
            onClick={() => save.mutate({ weeklyTargetMinutes: minutes })}
          >
            {save.isPending
              ? t('settings.week.saving')
              : t('settings.week.save')}
          </Button>
        </div>
      </SettingsItem>
      {save.isError ? (
        <div className="px-5 sm:px-8 py-4">
          <SaveError error={save.error} />
        </div>
      ) : null}
    </SettingsRow>
  )
}
