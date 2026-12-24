import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import type { CalcMethod, Weekday } from '@tis3a/contracts'
import { CitySearch } from '@/shared/components/common/CitySearch'
import { Segmented } from '@/shared/components/common/Segmented'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { fullDate, localDateIn } from '@/shared/lib/date'
import { weekStartOptions } from '@/shared/lib/week'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { useTourStore } from '@/shared/stores/tour-store'
import { useCompleteOnboarding, useSaveLocation } from '../api/mutations'
import {
  MIN_SEARCH_LENGTH,
  useCitySearch,
  usePrayerPreview,
  useReversePlace,
} from '../api/queries'
import { useGeolocation } from '../hooks/use-geolocation'
import { DEFAULT_METHOD } from '../lib/methods'
import type { Place } from '../types'
import {
  EASE_OUT,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { PlaceArt } from './IntroArt'
import { MethodSettings } from './MethodSettings'
import { PrayerTimes } from './PrayerTimes'

// Nominatim matches whole words only: wait for a pause long enough to mean the name is typed.
const SEARCH_DELAY_MS = 800

/** Monday, the domain default (0 = Monday … 6 = Sunday). */
const DEFAULT_WEEK_START: Weekday = 0

/**
 * The place: the detected (or searched) city and today's five times there; the method and the week start wait behind
 * "More settings" with their defaults. Confirming saves it, finishes onboarding and opens Today,
 * where the tour of the app starts.
 */
export function LocationStep() {
  const navigate = useNavigate()
  const startTour = useTourStore((state) => state.setStep)
  const geo = useGeolocation()
  const reverse = useReversePlace(geo.status === 'granted' ? geo.coords : null)
  // The user's choice, kept as picked: the search that found it is gone once the box clears.
  const [picked, setPicked] = useState<Place | null>(null)
  const [wantsSearch, setWantsSearch] = useState(false)
  const [text, setText] = useState('')
  const [method, setMethod] = useState<CalcMethod>(DEFAULT_METHOD)
  const [weekStartDow, setWeekStartDow] = useState<Weekday>(DEFAULT_WEEK_START)

  const term = useDebouncedValue(text.trim(), SEARCH_DELAY_MS)
  const search = useCitySearch(term)
  const place = picked ?? reverse.data ?? null
  const preview = usePrayerPreview(place, method)
  const save = useSaveLocation()
  const scope = useRef<HTMLDivElement>(null)
  // Arriving from the tour: the pin drops onto the globe, then the step settles in.
  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return
      }
      gsap
        .timeline({ defaults: { ease: EASE_OUT } })
        .from('[data-place-part]', {
          y: 18,
          opacity: 0,
          duration: 0.5,
          stagger: 0.08,
        })
        .from('[data-pin]', { y: -70, duration: 0.9, ease: 'bounce.out' }, 0.15)
        .fromTo(
          '[data-ripple]',
          { scale: 0.2, opacity: 1, transformOrigin: '50% 50%' },
          { scale: 2.4, opacity: 0, duration: 0.8, ease: 'power2.out' },
          0.75,
        )
    },
    { scope },
  )
  const complete = useCompleteOnboarding()
  // Once saved and finished, the button stays busy until Today opens.
  const busy = save.isPending || complete.isPending || complete.isSuccess
  const failed = save.error ?? complete.error
  const chooseOtherRef = useRef<HTMLButtonElement>(null)

  // After a pick, focus leaves the search box (on a phone the keyboard closes) for the button next to the city's name.
  useEffect(() => {
    if (picked) {
      chooseOtherRef.current?.focus()
    }
  }, [picked])

  const locating =
    geo.status === 'locating' || (geo.status === 'granted' && reverse.isPending)
  // A pick closes the search, whatever opened it.
  const showSearch =
    wantsSearch ||
    (!picked && (geo.status === 'unavailable' || reverse.isError))
  const searchable = term.length >= MIN_SEARCH_LENGTH && term === text.trim()

  const onSelect = (key: string) => {
    const found = search.data?.find((candidate) => candidate.key === key)
    if (found) {
      setPicked(found)
      setText('')
      setWantsSearch(false)
    }
  }

  const onContinue = () => {
    if (!place) {
      return
    }
    save.mutate(
      { place, method, weekStartDow },
      {
        onSuccess: () =>
          complete.mutate(undefined, {
            onSuccess: () => {
              startTour(0)
              void navigate({ to: '/today', viewTransition: true })
            },
          }),
      },
    )
  }

  return (
    <div ref={scope} className="flex flex-col gap-6">
      <div data-place-part className="flex justify-center text-foreground">
        <PlaceArt />
      </div>
      <div
        data-place-part
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <h1 className="header-md break-words text-foreground">
          {place
            ? t('onboarding.location.inCity', { city: place.city })
            : t('onboarding.location.title')}
        </h1>
        {showSearch ? null : (
          <Button
            ref={chooseOtherRef}
            type="button"
            variant="outline"
            className="h-11 px-4"
            onClick={() => setWantsSearch(true)}
          >
            {t('onboarding.location.chooseOther')}
          </Button>
        )}
      </div>

      {locating ? (
        <output className="paragraph-sm text-muted-foreground">
          {t('onboarding.location.explain')} {t('onboarding.location.locating')}
        </output>
      ) : null}

      {reverse.isError ? (
        <Alert variant="destructive">
          <AlertDescription className="text-current">
            {t('onboarding.location.placeFailed')}
          </AlertDescription>
        </Alert>
      ) : null}

      {showSearch ? (
        <CitySearch
          focusOnMount={wantsSearch}
          value={text}
          onValueChange={setText}
          options={searchable ? search.data : undefined}
          searchable={searchable}
          pending={search.isFetching}
          error={search.isError ? errorMessage(search.error) : undefined}
          onRetry={() => void search.refetch()}
          onSelect={onSelect}
        />
      ) : null}

      {place ? (
        <PrayerTimes
          preview={preview}
          date={fullDate(localDateIn(place.timezone))}
        />
      ) : null}

      <details className="group rounded-2xl border bg-card text-card-foreground">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 text-sm font-medium focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:px-6 [&::-webkit-details-marker]:hidden">
          {t('onboarding.location.more')}
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <div className="flex flex-col gap-5 px-5 pb-5 sm:px-6 sm:pb-6">
          <MethodSettings value={method} onChange={setMethod} />
          <div className="flex flex-col gap-2">
            {/* The group carries the same name for screen readers. */}
            <p aria-hidden="true" className="text-sm font-medium">
              {t('onboarding.account.weekStart')}
            </p>
            <Segmented
              className="grid grid-cols-4 rounded-3xl sm:grid-cols-7"
              label={t('onboarding.account.weekStart')}
              options={weekStartOptions()}
              value={String(weekStartDow)}
              onValueChange={(day) => setWeekStartDow(Number(day) as Weekday)}
            />
          </div>
        </div>
      </details>

      {failed ? (
        <Alert variant="destructive">
          <AlertDescription className="text-current">
            {errorMessage(failed)}
          </AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="button"
        className="h-11 w-full px-6 text-base sm:w-auto sm:self-end"
        disabled={!place || busy}
        onClick={onContinue}
      >
        {busy
          ? t('onboarding.location.saving')
          : t('onboarding.location.looksRight')}
      </Button>
    </div>
  )
}
