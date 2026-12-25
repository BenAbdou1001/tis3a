import { useForm, useStore } from '@tanstack/react-form'
import { CLOSE_NOTE_MAX } from '@tis3a/contracts'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ConfirmDialog } from '@/shared/components/common/ConfirmDialog'
import { DaySky } from '@/shared/components/common/DaySky'
import { Dot } from '@/shared/components/common/Dot'
import { GuideBar } from '@/shared/components/common/GuideBar'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { GuideLater } from '@/shared/components/common/GuideLater'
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
import { SKY_TONES, doneAt, skyTone } from '@/shared/lib/sky'
import { cn } from '@/shared/lib/utils'
import { useCloseDay } from '../api/mutations'
import { useDayFilm } from '../hooks/use-day-film'
import type { CloseArea, CloseHabit, ClosePreview } from '../types'
import { SharePanel } from './SharePanel'

interface CloseSkyProps {
  preview: ClosePreview
  areas: CloseArea[]
  /** The day before, closed the morning after. */
  yesterday: boolean
  /** Where the button that opened it stands. */
  from: { x: number; y: number }
  /** The first close, led one step at a time; `isFirst`: the day is the user's first one. */
  guide: { isFirst: boolean } | null
  habitCheck: (habit: CloseHabit) => ReactNode
  onClose: () => void
}

const isOpen = (habit: CloseHabit) =>
  habit.status !== 'done' && habit.status !== 'late'

type Step = 'habits' | 'note' | 'seal'

/** What the guide's dot stands beside at each step. */
const TARGETS: Readonly<Record<Step, string>> = {
  habits: '[data-guide="close-habits"] li',
  note: '[data-guide="close-note"]',
  seal: '[data-guide="close-seal"]',
}

/** The closing screen: the day replays on the sky, then a habit to tick, a line to keep, and the sky becomes the share image. */
export function CloseSky({
  preview,
  areas,
  yesterday,
  from,
  guide,
  habitCheck,
  onClose,
}: CloseSkyProps) {
  const { close, tomorrow } = preview
  // A day without sessions has no image to show: closed, it goes straight back to Today.
  const card = preview.sessions.length ? close : null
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
    guided: guide !== null,
    closed: card !== null,
  })
  const steps: Step[] = openHabits.length
    ? ['habits', 'note', 'seal']
    : ['note', 'seal']
  const [step, setStep] = useState(0)
  const current = guide ? steps[step] : null
  /** All of the form at once, or the guide's step of it. */
  const shows = (part: Step) => !guide || current === part
  const [used, setUsed] = useState(false)
  const sealRef = useRef<HTMLButtonElement>(null)
  const form = useForm({
    defaultValues: { note: '' },
    onSubmit: async ({ value }) => {
      // Enter on the line of the guided note.
      if (guide && current !== 'seal') {
        setStep(step + 1)
        return
      }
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
  }, [film.over, card])
  // "Next" leaves with the last step.
  useEffect(() => {
    if (current === 'seal') {
      sealRef.current?.focus()
    }
  }, [current])
  const isOver = close !== null && !card
  useEffect(() => {
    if (isOver) {
      onClose()
    }
    // Once: it unmounts the sky.
  }, [isOver, onClose])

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

  const day = yesterday ? 'yesterday' : 'today'
  const ideas = worked.length
    ? [
        t('close.guide.ideas.calm'),
        t('close.guide.ideas.tired'),
        t('close.guide.ideas.step'),
      ]
    : [t('close.guide.ideas.busy'), t('close.guide.ideas.again')]
  /** What the guided sun is over: a session, or nothing. */
  const session = preview.sessions.find((entry) => {
    const done = doneAt(entry, film.minute)
    return done > 0 && done < 1
  })
  const area = areas.find((entry) => entry.id === session?.areaId)
  const prayer = preview.prayers
    .filter((entry) => session && entry.minute <= session.start)
    .at(-1)
  let passing: ReactNode = null
  if (area) {
    passing = (
      <>
        <Dot swatch={area.swatch} />
        {area.name}
        <span className="text-muted-foreground">
          {t(prayer ? `blocks.after_${prayer.name}` : 'blocks.before_fajr')}
        </span>
      </>
    )
  } else if (film.minute < (preview.prayers[0]?.minute ?? 0)) {
    passing = t('close.guide.film')
  }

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
            {card ? (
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
                  {guide ? null : (
                    <p className="text-sm text-muted-foreground">
                      {t('close.sky.cardHint')}
                    </p>
                  )}
                </header>
                <div className="mb-auto w-full max-w-md">
                  <SharePanel
                    close={card}
                    leave={guide ? undefined : t('close.sky.keep')}
                    onLeave={guard.requestClose}
                    onUsed={() => setUsed(true)}
                  />
                  {tomorrow && !yesterday && !guide ? (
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
                {guide ? (
                  <GuideBar
                    title={t('close.guide.card.title')}
                    text={t('close.guide.card.text')}
                    className="sticky bottom-0 w-full max-w-6xl shrink-0"
                  >
                    <div data-guide="close-leave" className="contents">
                      {used ? (
                        <Button type="button" onClick={guard.requestClose}>
                          {t('guide.ok')}
                        </Button>
                      ) : (
                        <GuideLater
                          label={t('close.sky.keep')}
                          onClick={guard.requestClose}
                        />
                      )}
                    </div>
                  </GuideBar>
                ) : null}
              </div>
            ) : null}
            <div
              ref={film.sky}
              className={cn(
                'absolute inset-0 flex flex-col overflow-x-hidden overflow-y-auto text-foreground transition-colors duration-700',
                SKY_TONES[
                  yesterday ? 'night' : skyTone(film.minute, preview.prayers)
                ],
                card && 'pointer-events-none',
              )}
            >
              <div className="mx-auto flex w-[min(66rem,84vw,130dvh)] shrink-0 grow flex-col pt-[max(5rem,11dvh)] pb-6">
                <DaySky
                  day={preview}
                  areas={areas}
                  minute={film.minute}
                  sign={inlineSign()}
                  labels={!card}
                />
                {card ? null : (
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
                          : t(
                              guide?.isFirst
                                ? 'close.guide.done'
                                : 'close.sky.done',
                            )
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
                    {guide && !film.over ? (
                      <p
                        aria-hidden="true"
                        className="flex min-h-7 items-center gap-2 text-lg"
                      >
                        {passing}
                      </p>
                    ) : null}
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
                        {openHabits.length && shows('habits') ? (
                          <section
                            data-guide="close-habits"
                            className="flex w-full flex-col items-center gap-2"
                          >
                            <h3
                              className={cn(
                                'text-sm text-muted-foreground',
                                guide && 'sr-only',
                              )}
                            >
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
                          {(field) =>
                            shows('note') ? (
                              <>
                                <Input
                                  data-guide="close-note"
                                  aria-label={t('close.sky.note')}
                                  placeholder={
                                    guide
                                      ? t('close.guide.note.placeholder')
                                      : t('close.sky.note')
                                  }
                                  maxLength={CLOSE_NOTE_MAX}
                                  value={field.state.value}
                                  onBlur={field.handleBlur}
                                  onChange={(event) =>
                                    field.handleChange(event.target.value)
                                  }
                                  className="h-12 text-center"
                                />
                                {guide ? (
                                  <div className="flex flex-wrap justify-center gap-2">
                                    {ideas.map((idea) => (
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
                                ) : null}
                              </>
                            ) : current === 'seal' &&
                              field.state.value.trim() ? (
                              <p className="max-w-full break-words">
                                «{field.state.value.trim()}»
                              </p>
                            ) : null
                          }
                        </form.Field>
                        {create.error ? (
                          <Alert variant="destructive">
                            <AlertDescription>
                              {errorMessage(create.error)}
                            </AlertDescription>
                          </Alert>
                        ) : null}
                        {shows('seal') ? (
                          <div className="flex gap-2">
                            <Button
                              ref={sealRef}
                              data-guide="close-seal"
                              type="submit"
                              className="min-h-12 px-6"
                              disabled={create.isPending}
                            >
                              {yesterday
                                ? t('close.sky.submitYesterday')
                                : t('close.sky.submit')}
                            </Button>
                            {guide ? null : (
                              <Button
                                type="button"
                                variant="ghost"
                                className="min-h-12"
                                onClick={guard.requestClose}
                              >
                                {t('close.sky.later')}
                              </Button>
                            )}
                          </div>
                        ) : null}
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
              {current && film.over && !card ? (
                <GuideBar
                  title={t(`close.guide.${current}.${day}`)}
                  text={t(
                    current === 'seal' && !worked.length
                      ? 'close.guide.seal.empty'
                      : `close.guide.${current}.text`,
                  )}
                  step={step + 1}
                  total={steps.length}
                  className="sticky bottom-3 mx-auto mb-3 w-[min(72rem,100%-1.5rem)] shrink-0"
                >
                  <GuideLater
                    label={t('close.sky.later')}
                    onClick={guard.requestClose}
                  />
                  {/* Its place stays: a second tap on it must not land on "later". */}
                  <Button
                    type="button"
                    className={current === 'seal' ? 'invisible' : undefined}
                    onClick={() => setStep(step + 1)}
                  >
                    {t('guide.next')}
                  </Button>
                </GuideBar>
              ) : null}
            </div>
            {current ? (
              <GuideDot
                onto={!film.over}
                reveal
                target={
                  card
                    ? used
                      ? '[data-guide="close-leave"] button'
                      : '[data-guide="share"] button'
                    : film.over
                      ? TARGETS[current]
                      : '[data-sun]'
                }
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog {...guard.confirmProps} />
    </>
  )
}
