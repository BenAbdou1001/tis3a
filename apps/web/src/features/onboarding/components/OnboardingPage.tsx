import { useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { DaySky } from '@/shared/components/common/DaySky'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { localDateIn, weekdayName } from '@/shared/lib/date'
import { inlineSign } from '@/shared/lib/motion'
import { SKY_TONES, skyHours, skyTone } from '@/shared/lib/sky'
import type { SkyPrayer } from '@/shared/lib/sky'
import { cn } from '@/shared/lib/utils'
import { minuteIn } from '@/shared/lib/week'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { useCompleteOnboarding, useSaveLocation } from '../api/mutations'
import { usePrayerPreview } from '../api/queries'
import { useFirstDay } from '../hooks/use-first-day'
import { arrivalOf } from '../lib/arrival'
import type { Place } from '../types'
import { CityQuestion } from './CityQuestion'

/** The empty sky before the city is known: the arc alone. */
const NO_DAY: SkyPrayer[] = [
  { name: 'fajr', minute: 0 },
  { name: 'isha', minute: 1 },
]

/**
 * The first minute: the city, the user's own day crossing the sky, and what is left of this week. Then the planning
 * page, where the guide goes on, or Today.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const root = useRef<HTMLElement>(null)
  const [place, setPlace] = useState<Place | null>(null)
  const preview = usePrayerPreview(place)
  const save = useSaveLocation()
  const complete = useCompleteOnboarding()
  const { update, setSun } = useFirstWeekStore()

  const prayers = save.isSuccess ? preview.data : undefined
  // Once per place: the sky does not move on while the user reads.
  const [clock, setClock] = useState({ date: '', minute: 0 })
  const film = useFirstDay({
    day: prayers ? skyHours({ prayers, sessions: [] }) : null,
    now: clock.minute,
  })
  const minute = film.minute ?? -1
  const arrival =
    prayers && film.over ? arrivalOf(clock.date, clock.minute, prayers) : null

  const answer = (found: Place) => {
    setPlace(found)
    setClock({
      date: localDateIn(found.timezone),
      minute: minuteIn(found.timezone),
    })
    if (preview.isError) {
      void preview.refetch()
    }
    save.mutate(found)
  }
  const leave = (to: '/plan' | '/today') =>
    complete.mutate(undefined, {
      onSuccess: ({ id }) => {
        const sun = root.current?.querySelector('[data-sun]')
        const box = sun?.getBoundingClientRect()
        setSun(
          box
            ? {
                x: box.left + box.width / 2,
                y: box.top + box.height / 2,
                size: box.width,
              }
            : null,
        )
        update(id, {
          step: 1,
          values: null,
          from: arrival?.from ?? null,
          today: to === '/today' ? 'home' : null,
        })
        void navigate({ to, viewTransition: true })
      },
    })
  const leaving = complete.isPending || complete.isSuccess

  return (
    <section
      ref={root}
      aria-label={t('onboarding.label')}
      className={cn(
        'fixed inset-0 overflow-x-hidden overflow-y-auto text-foreground transition-colors duration-700',
        prayers ? SKY_TONES[skyTone(minute, prayers)] : SKY_TONES.night,
      )}
    >
      <div className="mx-auto flex min-h-full w-[min(66rem,84vw,130dvh)] flex-col pt-[22dvh] sm:pt-[max(5rem,11dvh)] pb-8">
        <DaySky
          day={{ prayers: prayers ?? NO_DAY, sessions: [] }}
          areas={[]}
          minute={minute}
          sign={inlineSign()}
          labels
        />
        <div className="relative mx-auto mt-8 flex w-full max-w-lg grow flex-col items-center gap-4 text-center sm:-mt-[29%]">
          {arrival ? (
            <div
              key="now"
              className="flex animate-in flex-col items-center gap-4 fade-in-0 slide-in-from-bottom-2"
            >
              <h1 className="header-md">
                {arrival.daysLeft === 0
                  ? t('onboarding.now.over')
                  : t('onboarding.now.title', {
                      part: t(`onboarding.now.parts.${arrival.part}`),
                      day: weekdayName(clock.date),
                    })}
              </h1>
              <p className="text-muted-foreground">
                {arrival.daysLeft === 0
                  ? t('onboarding.now.overText')
                  : arrival.daysLeft === 7
                    ? t('onboarding.now.whole')
                    : t('onboarding.now.left', { count: arrival.daysLeft })}
              </p>
              {complete.error ? (
                <Alert variant="destructive">
                  <AlertDescription className="text-current">
                    {errorMessage(complete.error)}
                  </AlertDescription>
                </Alert>
              ) : null}
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  className="min-h-12 px-8 text-base"
                  disabled={leaving}
                  onClick={() => leave('/plan')}
                >
                  {t(leaving ? 'common.pending' : 'onboarding.now.start')}
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-12 px-5 text-base"
                  disabled={leaving}
                  onClick={() => leave('/today')}
                >
                  {t('guide.later')}
                </Button>
              </div>
            </div>
          ) : prayers ? (
            <div
              key="day"
              className="flex grow animate-in flex-col items-center gap-4 fade-in-0 slide-in-from-bottom-2"
            >
              <h1 className="header-md">{t('onboarding.day.title')}</h1>
              <p className="text-muted-foreground">
                {t('onboarding.day.text')}
              </p>
              <Button
                variant="ghost"
                className="mt-auto min-h-11"
                onClick={film.skip}
              >
                {t('onboarding.day.skip')}
              </Button>
            </div>
          ) : (
            <CityQuestion
              busy={save.isPending || (save.isSuccess && preview.isFetching)}
              error={save.error ?? preview.error}
              onAnswer={answer}
            />
          )}
        </div>
      </div>
    </section>
  )
}
