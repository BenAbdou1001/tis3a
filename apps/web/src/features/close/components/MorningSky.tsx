import { useForm, useStore } from '@tanstack/react-form'
import { CLOSE_NOTE_MAX } from '@tis3a/contracts'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { DaySky } from '@/shared/components/common/DaySky'
import { GuideDot } from '@/shared/components/common/GuideDot'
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
import { duration, weekdayName } from '@/shared/lib/date'
import { leaveOnScreen } from '@/shared/lib/leave-on-screen'
import { inlineSign } from '@/shared/lib/motion'
import { setSessionFlag } from '@/shared/lib/session-flags'
import { SKY_TONES, skyTone } from '@/shared/lib/sky'
import { cn } from '@/shared/lib/utils'
import { addDays } from '@/shared/lib/week'
import { toast } from '@/shared/stores/toast-store'
import { useCloseDay, useUndoClose } from '../api/mutations'
import { useClosePreview } from '../api/queries'
import { useMorningFilm } from '../hooks/use-morning-film'
import type { MorningPart } from '../hooks/use-morning-film'
import { isOpenHabit } from '../lib/habits'
import { laterFlag } from '../lib/later'
import type { CloseHabit, ClosePreview, MorningDay } from '../types'
import { OpenHabits } from './OpenHabits'

interface MorningSkyProps {
  day: MorningDay
  /** A habit's check (habits feature), for the habits left undone on `date`. */
  habitCheck: (habit: CloseHabit, date: string) => ReactNode
  /** `isEmpty`: nothing was done yesterday. */
  onEnd: (isEmpty: boolean) => void
}

/** The first morning: the sky that closed the evening opens the day, and comes down as its rows. */
export function MorningSky(props: MorningSkyProps) {
  const preview = useClosePreview(addDays(props.day.date, -1))
  return preview.isPending ? null : <Sky {...props} yesterday={preview.data} />
}

function Sky({
  day,
  yesterday,
  habitCheck,
  onEnd,
}: MorningSkyProps & {
  /** Absent when it could not be read: the morning goes without it. */
  yesterday: ClosePreview | undefined
}) {
  const date = addDays(day.date, -1)
  const night = yesterday?.sessionCount ? yesterday : null
  const create = useCloseDay(date)
  const undo = useUndoClose()
  const [part, setPart] = useState<MorningPart>(
    night && !night.close ? 'open' : 'night',
  )
  // Ticking one keeps its row: the list is the one the day ended with.
  const [openHabits] = useState(() =>
    (night?.habits ?? []).filter(isOpenHabit).map((habit) => habit.id),
  )
  const titleRef = useRef<HTMLHeadingElement>(null)
  const form = useForm({
    defaultValues: { note: '' },
    onSubmit: async ({ value }) => {
      try {
        await create.mutateAsync(value.note)
        setPart('sealed')
      } catch {
        // Shown from `create.error` above the button.
      }
    },
  })
  const dirty = useStore(form.store, (state) => state.isDirty)

  const end = () => {
    if (night && !night.close) {
      // Left open: its card keeps it, and the guide goes on with the new day.
      setSessionFlag(laterFlag(date))
    }
    onEnd(!night)
    document.getElementById('main-content')?.focus()
    if (create.data) {
      const { id } = create.data
      toast(t('close.review.closedYesterday'), {
        action: { label: t('common.undo'), onClick: () => undo.mutate(id) },
      })
    }
  }
  const film = useMorningFilm({
    day,
    part,
    hasNight: night !== null,
    onPart: setPart,
    onEnd: end,
  })
  const guard = useDirtyGuard(part === 'note' && dirty, end)
  // The buttons leave with their part: focus goes to the title of the next one.
  useEffect(() => {
    titleRef.current?.focus()
  }, [part])

  const isNight = part !== 'dawn' && part !== 'landing'
  const waits = part === 'open' || part === 'note'
  const last = t('close.sky.yesterday', { day: weekdayName(date) })
  const note = night?.close?.note
  let title = ''
  let words: ReactNode = null
  if (!isNight) {
    const isMorning =
      day.minute <
      (day.prayers.find(({ name }) => name === 'dhuhr')?.minute ?? 0)
    // Work of yesterday from another device: not away after all.
    const kind = day.kind === 'back' && night ? 'day' : day.kind
    title = t(
      kind === 'back'
        ? 'close.morning.back'
        : isMorning
          ? 'close.morning.hello'
          : 'close.morning.welcome',
      { name: day.name },
    )
    words =
      kind === 'back'
        ? t('close.morning.left', { count: day.daysLeft })
        : t(
            kind === 'week'
              ? 'close.morning.week'
              : night
                ? 'close.morning.day'
                : 'close.morning.fresh',
          )
  } else if (part === 'note') {
    title = t('close.guide.note.yesterday')
  } else if (part === 'sealed') {
    title = t('close.review.closedYesterday')
    words = note ? `«${note}»` : null
  } else if (night) {
    title = last
    words = night.close ? (note ? `«${note}»` : null) : t('close.morning.open')
  }

  return (
    <>
      <Dialog open onOpenChange={guard.onOpenChange}>
        <DialogContent
          {...guard.contentProps}
          ref={leaveOnScreen}
          showCloseButton={false}
          className="top-0 left-0 block h-dvh max-w-none translate-none overflow-hidden rounded-none! border-0 bg-transparent! p-0 shadow-none sm:max-w-none"
        >
          <DialogTitle className="sr-only">
            {t('close.morning.title')}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t('close.morning.description')}
          </DialogDescription>
          <div ref={film.setRoot} className="absolute inset-0">
            <div
              ref={film.sky}
              className={cn(
                'absolute inset-0 flex flex-col overflow-x-hidden overflow-y-auto text-foreground transition-colors duration-1000',
                SKY_TONES[
                  isNight ? 'night' : skyTone(film.minute, day.prayers)
                ],
              )}
            >
              <div className="mx-auto flex w-[min(66rem,84vw,130dvh)] shrink-0 grow flex-col pt-[max(5rem,11dvh)] pb-6">
                <div
                  key={isNight ? 'night' : 'day'}
                  className="animate-in duration-700 fade-in-0"
                >
                  <DaySky
                    day={
                      isNight
                        ? (night ?? { prayers: day.prayers, sessions: [] })
                        : { prayers: day.prayers, sessions: day.plan }
                    }
                    areas={day.areas}
                    minute={isNight ? Infinity : film.minute}
                    sign={inlineSign()}
                    labels
                    ahead={!isNight}
                  />
                </div>
                <form
                  noValidate
                  className="relative mx-auto mt-6 flex w-full max-w-md grow flex-col items-center text-center sm:-mt-[31%]"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void form.handleSubmit()
                  }}
                >
                  <div
                    key={title}
                    className="flex w-full animate-in flex-col items-center gap-4 duration-500 fade-in-0 slide-in-from-bottom-2"
                  >
                    <h2
                      ref={titleRef}
                      tabIndex={-1}
                      className="text-xl font-medium outline-none sm:text-3xl"
                    >
                      {title}
                    </h2>
                    {night && (part === 'night' || part === 'open') ? (
                      <p className="text-5xl leading-tight font-semibold tabular-nums sm:text-7xl">
                        {duration(night.minutes)}
                      </p>
                    ) : null}
                    {words ? (
                      <p className="hang-quotes max-w-full text-lg break-words">
                        {words}
                      </p>
                    ) : null}
                    {part === 'open' ? (
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button
                          type="button"
                          className="min-h-12 px-6"
                          onClick={() => setPart('note')}
                        >
                          {t('close.morning.seal')}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="min-h-12 px-6"
                          onClick={() => setPart('dawn')}
                        >
                          {t('close.morning.notNow')}
                        </Button>
                      </div>
                    ) : null}
                    {night && part === 'note' ? (
                      <>
                        {openHabits.length ? (
                          <section className="flex w-full flex-col items-center gap-2">
                            <h3 className="text-sm text-muted-foreground">
                              {t('close.sky.habitsYesterday')}
                            </h3>
                            <OpenHabits
                              habits={night.habits.filter((habit) =>
                                openHabits.includes(habit.id),
                              )}
                              habitCheck={(habit) => habitCheck(habit, date)}
                            />
                          </section>
                        ) : null}
                        <form.Field name="note">
                          {(field) => (
                            <>
                              <Input
                                aria-label={t('close.sky.note')}
                                placeholder={t('close.morning.note')}
                                maxLength={CLOSE_NOTE_MAX}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(event) =>
                                  field.handleChange(event.target.value)
                                }
                                className="h-12 text-center"
                              />
                              <div className="flex flex-wrap justify-center gap-2">
                                {[
                                  t('close.guide.ideas.calm'),
                                  t('close.guide.ideas.tired'),
                                  t('close.guide.ideas.step'),
                                ].map((idea) => (
                                  <Button
                                    key={idea}
                                    type="button"
                                    variant="secondary"
                                    className="min-h-11 rounded-full px-4"
                                    onClick={() => field.handleChange(idea)}
                                  >
                                    {idea}
                                  </Button>
                                ))}
                              </div>
                            </>
                          )}
                        </form.Field>
                        {create.error ? (
                          <Alert variant="destructive">
                            <AlertDescription>
                              {errorMessage(create.error)}
                            </AlertDescription>
                          </Alert>
                        ) : null}
                        <Button
                          type="submit"
                          className="min-h-12 px-6"
                          disabled={create.isPending}
                        >
                          {t('close.sky.submitYesterday')}
                        </Button>
                      </>
                    ) : null}
                  </div>
                  {waits ? null : (
                    <Button
                      type="button"
                      variant="ghost"
                      className="mt-auto min-h-11"
                      onClick={end}
                    >
                      {t('close.sky.skip')}
                    </Button>
                  )}
                </form>
              </div>
            </div>
            {isNight ? null : (
              <GuideDot
                onto={part === 'dawn'}
                target={part === 'dawn' ? '[data-sun]' : '[data-now]'}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
