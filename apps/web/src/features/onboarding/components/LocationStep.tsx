import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import type { CalcMethod, Weekday } from '@tis3a/contracts'
import { CitySearch } from '@/shared/components/common/CitySearch'
import { Segmented } from '@/shared/components/common/Segmented'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { fullDate, localDateIn } from '@/shared/lib/date'
import { weekStartOptions } from '@/shared/lib/week'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { useSaveLocation } from '../api/mutations'
import {
  MIN_SEARCH_LENGTH,
  useCitySearch,
  usePrayerPreview,
  useReversePlace,
} from '../api/queries'
import { useGeolocation } from '../hooks/use-geolocation'
import { DEFAULT_METHOD } from '../lib/methods'
import type { Place } from '../types'
import { MethodSettings } from './MethodSettings'
import { PrayerTimes } from './PrayerTimes'

// Nominatim matches whole words only: wait for a pause long enough to mean the name is typed.
const SEARCH_DELAY_MS = 800

/** Monday, the domain default (0 = Monday … 6 = Sunday). */
const DEFAULT_WEEK_START: Weekday = 0

/** Step 2: the detected (or searched) city, today's five times there, the method, the week start and "looks right". */
export function LocationStep() {
  const navigate = useNavigate()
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
          void navigate({ to: '/onboarding', search: { step: 3 } }),
      },
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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

      <div className="flex flex-col gap-5 rounded-2xl border bg-card p-5 text-card-foreground sm:p-6">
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

      {save.isError ? (
        <Alert variant="destructive">
          <AlertDescription className="text-current">
            {errorMessage(save.error)}
          </AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="button"
        className="h-11 w-full px-6 text-base sm:w-auto sm:self-end"
        disabled={!place || save.isPending}
        onClick={onContinue}
      >
        {save.isPending
          ? t('onboarding.location.saving')
          : t('onboarding.location.looksRight')}
      </Button>
    </div>
  )
}
