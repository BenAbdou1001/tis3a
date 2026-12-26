import { useState } from 'react'
import type { Weekday } from '@tis3a/contracts'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { Segmented } from '@/shared/components/common/Segmented'
import { Stepper } from '@/shared/components/common/Stepper'
import { Button } from '@/shared/components/ui/button'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { t } from '@/shared/i18n/t'
import { dayMonth, weekdayName } from '@/shared/lib/date'
import { hoursPerPoint } from '../api/mappers'
import { useSaveSettings } from '../api/mutations'
import { weekStartOptions } from '@/shared/lib/week'
import { WEEKLY_TARGET } from '../lib/options'
import type { SettingsView } from '../types'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

/** The first day of the week and the days without focus (saved at once), and the weekly target (set with the stepper, then saved). */
export function WeekRow({ settings }: { settings: SettingsView }) {
  const save = useSaveSettings()
  const savedHours = settings.weeklyTargetMinutes / 60
  const [hours, setHours] = useState(savedHours)
  const minutes = Math.round(hours * 60)
  const saveOff = useSaveSettings()
  // The picks not answered yet; null shows what is saved.
  const [picked, setPicked] = useState<Weekday[] | null>(null)
  const daysOff = picked ?? settings.daysOff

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
        stacked
        label={t('settings.week.daysOff')}
        description={t('settings.week.daysOffNote')}
      >
        <ToggleGroup
          type="multiple"
          spacing={1}
          aria-label={t('settings.week.daysOff')}
          value={daysOff.map(String)}
          onValueChange={(days) => {
            const next = days.map((day) => Number(day) as Weekday)
            setPicked(next)
            saveOff.mutate(
              { daysOff: next },
              { onError: () => setPicked(null) },
            )
          }}
          className="grid w-full grid-cols-4 rounded-3xl bg-muted p-1 lg:grid-cols-7 xl:grid-cols-4"
        >
          {weekStartOptions().map(({ value, label }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              // One day at least is left to plan.
              disabled={
                daysOff.length === 6 && !daysOff.map(String).includes(value)
              }
              className="min-h-11 rounded-full px-2 hover:bg-background/60 focus-visible:ring-ring sm:px-4"
            >
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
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
      {save.isError || saveOff.isError ? (
        <div className="px-5 sm:px-8 py-4">
          <SaveError error={save.error ?? saveOff.error} />
        </div>
      ) : null}
    </SettingsRow>
  )
}
