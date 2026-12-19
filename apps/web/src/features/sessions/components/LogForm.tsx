import { useForm, useStore } from '@tanstack/react-form'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hm, hmRange, weekdayName } from '@/shared/lib/date'
import { toCreateRequest, toOverlapSpan } from '../api/mappers'
import { useLogSession } from '../api/mutations'
import { logDayOptions } from '../api/queries'
import type { LogWorkData } from '../api/queries'
import {
  LAST_MINUTE,
  logDefaults,
  logPlacement,
  logProblem,
  pickTask,
} from '../lib/log-form'
import { logFormSchema } from '../lib/schema'
import { parseClockInput } from '../lib/time-input'
import type { LogBlock, LogFormValues, Span } from '../types'
import { ChoiceChips } from './ChoiceChips'
import { DayPicker } from './DayPicker'
import { LogTimes } from './LogTimes'
import { TaskSelect } from './TaskSelect'

interface LogFormProps {
  data: LogWorkData
  block?: LogBlock
  date?: string
  onClose: () => void
}

/** What (area, then an open task of it), then when (day, then a preset or custom start–end); the footer says what is saved. */
export function LogForm({ data, block, date, onClose }: LogFormProps) {
  const { week, areas, tasks, sessions } = data
  const log = useLogSession()
  // Until the user picks a length or types a time, a new day gets its own default times.
  const [timesTouched, setTimesTouched] = useState(false)
  // A session the server found in the way (another tab logged it): counted as busy like the loaded ones.
  const serverBusy = toOverlapSpan(log.error)
  const busyOn = (date: string): Span[] => [
    ...sessions.filter((s) => s.date === date),
    ...(serverBusy?.date === date ? [serverBusy] : []),
  ]
  const latestOn = (date: string) =>
    date === week.today ? week.now : LAST_MINUTE
  // The block, or the 90 minutes before now; on an earlier day, the same times of that day.
  const window = block ?? { start: Math.max(0, week.now - 90), end: week.now }
  const defaultsOn = (date: string) =>
    logDefaults(window, busyOn(date), latestOn(date))
  // Computed once: a form whose defaults change resets itself, so a refetch or a new minute must not move them.
  const [defaultValues] = useState((): LogFormValues => {
    // A day outside this week's elapsed days falls back to today.
    const day =
      date && date >= week.weekStart && date <= week.today ? date : week.today
    const first = defaultsOn(day)
    const areaId =
      areas.find((area) => area.id === block?.areaId)?.id ?? areas[0]?.id ?? ''
    return {
      areaId,
      taskId: pickTask(tasks, areaId),
      date: day,
      preset: first.preset,
      start: hm(first.start),
      end: hm(first.end),
    }
  })
  const form = useForm({
    defaultValues,
    validators: { onSubmit: logFormSchema },
    onSubmit: async ({ value }) => {
      const start = parseClockInput(value.start)
      const end = parseClockInput(value.end)
      if (start === null || end === null) {
        return
      }
      try {
        await log.mutateAsync({
          body: toCreateRequest({ ...value, start, end }),
          areaName: areas.find((a) => a.id === value.areaId)?.name ?? '',
        })
      } catch {
        // Shown from `log.error`: an overlap as the problem line, anything else above the form.
        return
      }
      onClose()
    },
  })
  const values = useStore(form.store, (state) => state.values)
  const dirty = useStore(form.store, (state) => state.isDirty)
  const submitting = useStore(form.store, (state) => state.isSubmitting)
  const guard = useDirtyGuard(dirty, onClose)
  const day = useQuery(logDayOptions(values.date))

  const start = parseClockInput(values.start)
  const end = parseClockInput(values.end)
  const latest = latestOn(values.date)
  const problem = logProblem(start, end, busyOn(values.date), latest)
  const area = areas.find((a) => a.id === values.areaId)
  const task = tasks.find((entry) => entry.id === values.taskId)
  const setTimes = (preset: number | null, times: Span) => {
    form.setFieldValue('preset', preset)
    form.setFieldValue('start', hm(times.start))
    form.setFieldValue('end', hm(times.end))
  }
  const touch =
    <Args extends unknown[]>(run: (...args: Args) => void) =>
    (...args: Args) => {
      setTimesTouched(true)
      run(...args)
    }
  const ok = !problem && start !== null && end !== null
  const summary =
    ok && area
      ? t('sessions.log.summary', {
          what: task ? `${area.name} · ${task.title}` : area.name,
          // FR-05: "{area} · {task} · {day} HH:MM–HH:MM ({length})"; today reads "اليوم", another day its weekday.
          day:
            values.date === week.today
              ? t('sessions.log.today')
              : weekdayName(values.date),
          range: hmRange(start, end),
          length: duration(end - start),
        })
      : ''

  return (
    <>
      <FormDialog
        title={t('sessions.log.title')}
        description={t('sessions.log.description')}
        onOpenChange={guard.onOpenChange}
        contentProps={guard.contentProps}
      >
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            if (!problem) {
              void form.handleSubmit()
            }
          }}
        >
          {log.error && !serverBusy ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage(log.error)}</AlertDescription>
            </Alert>
          ) : null}
          <fieldset className="flex min-w-0 flex-col gap-3">
            <legend className="mb-3 text-sm font-medium">
              {t('sessions.log.what')}
            </legend>
            <ChoiceChips
              label={t('sessions.log.area')}
              value={values.areaId}
              onValueChange={(areaId) => {
                form.setFieldValue('areaId', areaId)
                // A task always belongs to the logged area.
                form.setFieldValue('taskId', pickTask(tasks, areaId))
              }}
              options={areas.map((entry) => ({
                value: entry.id,
                label: (
                  <>
                    <Dot swatch={entry.swatch} />
                    {entry.name}
                  </>
                ),
              }))}
            />
            <TaskSelect
              areaName={area?.name ?? ''}
              tasks={tasks.filter((entry) => entry.areaId === values.areaId)}
              value={values.taskId}
              onChange={(taskId) => form.setFieldValue('taskId', taskId)}
            />
          </fieldset>
          <fieldset className="flex min-w-0 flex-col gap-3">
            <legend className="mb-3 text-sm font-medium">
              {t('sessions.log.when')}
            </legend>
            <DayPicker
              week={week}
              value={values.date}
              onChange={(date) => {
                form.setFieldValue('date', date)
                if (!timesTouched) {
                  const next = defaultsOn(date)
                  setTimes(next.preset, next)
                }
              }}
            />
            <LogTimes
              values={values}
              start={start}
              end={end}
              latest={latest}
              problem={problem}
              placement={
                ok && day.data ? logPlacement(day.data, { start, end }) : ''
              }
              onPreset={touch((length: number) =>
                start === null
                  ? undefined
                  : setTimes(length, { start, end: start + length }),
              )}
              onCustom={touch(() => form.setFieldValue('preset', null))}
              onStart={touch((text: string) =>
                form.setFieldValue('start', text),
              )}
              onEnd={touch((text: string) => form.setFieldValue('end', text))}
              onFix={touch((times: Span) => setTimes(null, times))}
            />
          </fieldset>
          <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
            <p
              className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
              title={summary}
            >
              {summary}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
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
                disabled={problem !== null || submitting}
              >
                {submitting ? t('common.pending') : t('sessions.log.submit')}
              </Button>
            </div>
          </div>
        </form>
      </FormDialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
