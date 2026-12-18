import { useRef } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { LOG_PRESETS } from '../lib/log-form'
import type { LogProblem } from '../lib/log-form'
import { parseClockInput } from '../lib/time-input'
import type { LogFormValues, Span } from '../types'
import { ChoiceChips } from './ChoiceChips'

interface LogTimesProps {
  values: LogFormValues
  /** Parsed `values.start` / `values.end`. */
  start: number | null
  end: number | null
  /** The latest end allowed on the picked day. */
  latest: number
  problem: LogProblem | null
  /** Where the session lands ("تُحسب في بعد الظهر (13:00–16:00)"); empty while unknown. */
  placement: string
  onPreset: (length: number) => void
  onCustom: () => void
  onStart: (text: string) => void
  onEnd: (text: string) => void
  onFix: (times: Span) => void
}

const CUSTOM = 'custom'
const MESSAGE_ID = 'log-time-message'

/** How long: a preset, or custom start–end typed freely; under it the problem with its fix, or the times. */
export function LogTimes({
  values,
  start,
  end,
  latest,
  problem,
  placement,
  onPreset,
  onCustom,
  onStart,
  onEnd,
  onFix,
}: LogTimesProps) {
  const custom = values.preset === null
  // Set when Custom is picked: the start input takes focus once, as soon as it mounts.
  const focusStart = useRef(false)
  const openCustom = () => {
    focusStart.current = true
    onCustom()
  }
  // "1405" reads "14:05" once the field is left.
  const tidy = (text: string, set: (text: string) => void) => {
    const minute = parseClockInput(text)
    if (minute !== null) {
      set(hm(minute))
    }
  }
  return (
    <>
      <ChoiceChips
        label={t('sessions.log.length')}
        value={custom ? CUSTOM : String(values.preset)}
        onValueChange={(next) =>
          next === CUSTOM ? openCustom() : onPreset(Number(next))
        }
        options={[
          ...LOG_PRESETS.map((length) => ({
            value: String(length),
            label: duration(length),
            disabled: start === null || start + length > latest,
          })),
          { value: CUSTOM, label: t('sessions.log.custom') },
        ]}
      />
      {custom ? (
        <div className="flex items-center gap-2">
          <Input
            ref={(input) => {
              if (input && focusStart.current) {
                focusStart.current = false
                input.focus()
              }
            }}
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            aria-label={t('sessions.log.start')}
            placeholder={t('sessions.log.placeholder')}
            aria-invalid={start === null ? true : undefined}
            aria-describedby={MESSAGE_ID}
            className="h-11 w-24 text-center font-num"
            value={values.start}
            onChange={(event) => onStart(event.target.value)}
            onBlur={(event) => tidy(event.target.value, onStart)}
          />
          <span aria-hidden="true" className="text-muted-foreground">
            –
          </span>
          <Input
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            aria-label={t('sessions.log.end')}
            placeholder={t('sessions.log.placeholder')}
            aria-invalid={
              end === null || (start !== null && end <= start)
                ? true
                : undefined
            }
            aria-describedby={MESSAGE_ID}
            className="h-11 w-24 text-center font-num"
            value={values.end}
            onChange={(event) => onEnd(event.target.value)}
            onBlur={(event) => tidy(event.target.value, onEnd)}
          />
          <span className="ms-1 text-sm font-medium whitespace-nowrap">
            {start !== null && end !== null && end > start
              ? duration(end - start)
              : '—'}
          </span>
        </div>
      ) : null}
      <output
        id={MESSAGE_ID}
        className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 text-xs"
      >
        {problem ? (
          <>
            <span className="font-medium text-warning">{problem.message}</span>
            {problem.fix ? (
              <Button
                type="button"
                variant="link"
                className="h-auto min-h-11 p-0 text-xs underline"
                onClick={() => problem.fix && onFix(problem.fix)}
              >
                {problem.fix.label}
              </Button>
            ) : null}
          </>
        ) : (
          <span className="text-muted-foreground">
            {!custom && start !== null && end !== null ? (
              <span className="font-num font-medium text-foreground">
                {hm(start)}–{hm(end)}
              </span>
            ) : null}
            {!custom && placement ? ' · ' : ''}
            {placement}
          </span>
        )}
      </output>
    </>
  )
}
