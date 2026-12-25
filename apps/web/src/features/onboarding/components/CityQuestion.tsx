import { useState } from 'react'
import { CitySearch } from '@/shared/components/common/CitySearch'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { errorMessage, t } from '@/shared/i18n/t'
import { MIN_SEARCH_LENGTH, useCitySearch } from '../api/queries'
import { useDeviceCity } from '../hooks/use-device-city'
import type { Place } from '../types'

// Nominatim matches whole words only: wait for a pause long enough to mean the name is typed.
const SEARCH_DELAY_MS = 800

interface CityQuestionProps {
  busy: boolean
  /** Why the last answer was not saved. */
  error: unknown
  onAnswer: (place: Place) => void
}

/** "You seem to be in Algiers": the city the device's time zone gives, or a search when it is another one. */
export function CityQuestion({ busy, error, onAnswer }: CityQuestionProps) {
  const { city, looking } = useDeviceCity()
  const [searching, setSearching] = useState(false)
  const [text, setText] = useState('')
  const term = useDebouncedValue(text.trim(), SEARCH_DELAY_MS)
  const search = useCitySearch(term)
  const searchable = term.length >= MIN_SEARCH_LENGTH && term === text.trim()
  const failure = error ? (
    <Alert variant="destructive">
      <AlertDescription className="text-current">
        {errorMessage(error)}
      </AlertDescription>
    </Alert>
  ) : null

  if (searching || (!looking && !city)) {
    return (
      <>
        <h1 className="header-md">{t('onboarding.city.ask')}</h1>
        <p className="text-muted-foreground">{t('onboarding.city.why')}</p>
        {failure}
        <div className="w-full max-w-sm text-start">
          <CitySearch
            focusOnMount={searching}
            value={text}
            onValueChange={setText}
            options={searchable ? search.data : undefined}
            searchable={searchable}
            pending={search.isFetching || busy}
            error={search.isError ? errorMessage(search.error) : undefined}
            onRetry={() => void search.refetch()}
            onSelect={(key) => {
              const found = search.data?.find((place) => place.key === key)
              if (found && !busy) {
                onAnswer(found)
              }
            }}
          />
        </div>
      </>
    )
  }
  return (
    <>
      <h1 aria-live="polite" className="header-md">
        {city
          ? t('onboarding.city.found', { city: city.city })
          : t('onboarding.city.looking')}
      </h1>
      <p className="text-muted-foreground">{t('onboarding.city.why')}</p>
      {failure}
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          className="min-h-12 px-6 text-base"
          disabled={!city || busy}
          onClick={() => city && onAnswer(city)}
        >
          {t(busy ? 'common.pending' : 'onboarding.city.yes')}
        </Button>
        <Button
          variant="ghost"
          className="min-h-12 px-5 text-base"
          disabled={busy}
          onClick={() => setSearching(true)}
        >
          {t('onboarding.city.another')}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {t('onboarding.city.how')}
      </p>
    </>
  )
}
