import { useForm, useStore } from '@tanstack/react-form'
import { SHARE_NOTE_MAX } from '@tis3a/contracts'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { Dot } from '@/shared/components/common/Dot'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { useDirtyGuard } from '@/shared/hooks/use-dirty-guard'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hm, weekdayName } from '@/shared/lib/date'
import { leaveOnScreen } from '@/shared/lib/leave-on-screen'
import { inlineSign } from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { useCloseDay } from '../api/mutations'
import { useDayFilm } from '../hooks/use-day-film'
import { doneAt, skyTone } from '../lib/sky'
import type { SkyTone } from '../lib/sky'
import type { CloseArea, CloseHabit, ClosePreview } from '../types'
import { DaySky } from './DaySky'
import { SharePanel } from './SharePanel'

interface CloseSkyProps {
  preview: ClosePreview
  areas: CloseArea[]
  /** The day before, closed the morning after. */
  yesterday: boolean
  /** Where the button that opened it stands. */
  from: { x: number; y: number }
  habitCheck: (habit: CloseHabit) => ReactNode
  onClose: () => void
}

const TONES: Readonly<Record<SkyTone, string>> = {
  dawn: 'theme-light bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))]',
  day: 'theme-light bg-background',
  asr: 'theme-light bg-[color-mix(in_oklab,var(--swatch-ochre)_20%,var(--background))]',
  dusk: 'theme-dark bg-[color-mix(in_oklab,var(--swatch-violet)_28%,var(--background))]',
  night: 'theme-dark bg-background',
}

const isOpen = (habit: CloseHabit) =>
  habit.status !== 'done' && habit.status !== 'late'

/** The closing screen: the day replays on the sky, then a habit to tick, a line to keep, and the sky becomes the share card. */
export function CloseSky({
  preview,
  areas,
  yesterday,
  from,
  habitCheck,
  onClose,
}: CloseSkyProps) {
  const { close, tomorrow } = preview
  const create = useCloseDay(preview.date)
  // Ticking one keeps its row: the list is the one the day ended with.
  const [openHabits] = useState(() =>
    preview.habits.filter(isOpen).map((habit) => habit.id),
  )
  const titleRef = useRef<HTMLHeadingElement>(null)
  const film = useDayFilm({
    day: preview,
    from,
    seconds: yesterday ? 2.4 : 3.8,
    closed: close !== null,
  })
  const form = useForm({
    defaultValues: { note: '' },
    onSubmit: async ({ value }) => {
      try {
        await create.mutateAsync(value.note)
      } catch {
        // Shown from `create.error` above the button.
      }
    },
  })
  const dirty = useStore(form.store, (state) => state.isDirty)
  const guard = useDirtyGuard(dirty && !close, onClose)

  // The skip button and the form leave with their part: focus goes to the title of the next one.
  useEffect(() => {
    if (film.over) {
      titleRef.current?.focus()
    }
  }, [film.over, close])

  const minutes = Math.round(
    preview.sessions.reduce(
      (sum, session) => sum + session.minutes * doneAt(session, film.minute),
      0,
    ),
  )
  const worked = areas
    .map((area) => ({
      ...area,
      minutes: preview.sessions
        .filter((session) => session.areaId === area.id)
        .reduce((sum, session) => sum + session.minutes, 0),
    }))
    .filter((area) => area.minutes > 0)

  return (
    <>
      <Dialog open onOpenChange={guard.onOpenChange}>
        <DialogContent
          {...guard.contentProps}
          ref={leaveOnScreen}
          showCloseButton={false}
          className="top-0 left-0 block h-dvh max-w-none translate-none overflow-hidden rounded-none! border-0 bg-transparent! p-0 shadow-none data-[state=open]:animate-none! sm:max-w-none"
        >
          <DialogTitle className="sr-only">{t('close.sky.title')}</DialogTitle>
          <DialogDescription className="sr-only">
            {t('close.sky.description')}
          </DialogDescription>
          <div ref={film.setRoot} className="absolute inset-0">
            {close ? (
              <div className="absolute inset-0 flex flex-col items-center gap-5 overflow-y-auto bg-background px-4 py-8 text-foreground">
                <header className="mt-auto flex flex-col items-center gap-1 text-center">
                  <h2
                    ref={titleRef}
                    tabIndex={-1}
                    className="text-2xl font-medium outline-none"
                  >
                    {yesterday
                      ? t('close.sky.cardYesterday')
                      : t('close.sky.card')}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {t('close.sky.cardHint')}
                  </p>
                </header>
                <div className="mb-auto w-full max-w-md">
                  <SharePanel
                    close={close}
                    preview={preview}
                    areas={areas}
                    leave={t('close.sky.keep')}
                    onLeave={guard.requestClose}
                  />
                  {tomorrow && !yesterday ? (
                    <p className="mt-3 text-center text-sm text-muted-foreground">
                      {t('close.sky.tomorrow')} {t(`blocks.${tomorrow.block}`)}{' '}
                      <span className="font-num">{hm(tomorrow.start)}</span>
                      {[
                        areas.find((area) => area.id === tomorrow.areaId)?.name,
                        tomorrow.taskTitle,
                      ]
                        .filter(Boolean)
                        .map((part) => ` · ${part}`)
                        .join('')}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
            <div
              ref={film.sky}
              className={cn(
                'absolute inset-0 overflow-x-hidden overflow-y-auto text-foreground transition-colors duration-700',
                TONES[
                  yesterday ? 'night' : skyTone(film.minute, preview.prayers)
                ],
                close && 'pointer-events-none',
              )}
            >
              <div className="mx-auto flex min-h-full w-[min(66rem,84vw,130dvh)] flex-col pt-[max(5rem,11dvh)] pb-6">
                <DaySky
                  day={preview}
                  areas={areas}
                  minute={film.minute}
                  sign={inlineSign()}
                  labels={!close}
                />
                {close ? null : (
                  <form
                    noValidate
                    className="relative mx-auto mt-6 flex w-full max-w-md grow flex-col items-center gap-4 text-center sm:-mt-[31%]"
                    onSubmit={(event) => {
                      event.preventDefault()
                      void form.handleSubmit()
                    }}
                  >
                    <h2
                      ref={titleRef}
                      tabIndex={-1}
                      className="text-xl font-medium outline-none sm:text-3xl"
                    >
                      {film.over
                        ? yesterday
                          ? t('close.sky.doneYesterday')
                          : t('close.sky.done')
                        : yesterday
                          ? t('close.sky.yesterday', {
                              day: weekdayName(preview.date),
                            })
                          : weekdayName(preview.date)}
                    </h2>
                    {preview.sessions.length ? (
                      <p className="text-5xl leading-tight font-semibold tabular-nums sm:text-7xl">
                        {duration(minutes)}
                      </p>
                    ) : (
                      <p className="text-muted-foreground">
                        {t('close.sky.noSessions')}
                      </p>
                    )}
                    {film.over ? (
                      <div className="flex w-full animate-in flex-col items-center gap-4 fade-in-0 slide-in-from-bottom-2">
                        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
                          {worked.map((area) => (
                            <li
                              key={area.id}
                              className="flex items-center gap-2"
                            >
                              <Dot swatch={area.swatch} />
                              {area.name}
                              <span className="text-muted-foreground">
                                {duration(area.minutes)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {openHabits.length ? (
                          <section className="flex w-full flex-col items-center gap-2">
                            <h3 className="text-sm text-muted-foreground">
                              {yesterday
                                ? t('close.sky.habitsYesterday')
                                : t('close.sky.habits')}
                            </h3>
                            <ul className="flex flex-wrap justify-center gap-2">
                              {preview.habits
                                .filter((habit) =>
                                  openHabits.includes(habit.id),
                                )
                                .map((habit) => (
                                  <li
                                    key={habit.id}
                                    className="flex min-h-12 items-center rounded-full bg-card pe-5 text-sm"
                                  >
                                    {habitCheck(habit)}
                                    {habit.name}
                                  </li>
                                ))}
                            </ul>
                          </section>
                        ) : null}
                        <form.Field name="note">
                          {(field) => (
                            <Input
                              aria-label={t('close.sky.note')}
                              placeholder={t('close.sky.note')}
                              // Short enough for the card.
                              maxLength={SHARE_NOTE_MAX}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) =>
                                field.handleChange(event.target.value)
                              }
                              className="h-12 text-center"
                            />
                          )}
                        </form.Field>
                        {create.error ? (
                          <Alert variant="destructive">
                            <AlertDescription>
                              {errorMessage(create.error)}
                            </AlertDescription>
                          </Alert>
                        ) : null}
                        <div className="flex gap-2">
                          <Button
                            type="submit"
                            className="min-h-12 px-6"
                            disabled={create.isPending}
                          >
                            {yesterday
                              ? t('close.sky.submitYesterday')
                              : t('close.sky.submit')}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="min-h-12"
                            onClick={guard.requestClose}
                          >
                            {t('close.sky.later')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        className="mt-auto min-h-11"
                        onClick={film.skip}
                      >
                        {t('close.sky.skip')}
                      </Button>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
