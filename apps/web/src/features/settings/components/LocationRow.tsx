import { useState } from 'react'
import { Segmented } from '@/shared/components/common/Segmented'
import { CitySearch } from '@/shared/components/common/CitySearch'
import { Button } from '@/shared/components/ui/button'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { errorMessage, t } from '@/shared/i18n/t'
import { localDateIn } from '@/shared/lib/date'
import { needsHighLatitudeRule, toLocationInput } from '../api/mappers'
import { useSaveSettings } from '../api/mutations'
import {
  MIN_SEARCH_LENGTH,
  useCitySearch,
  usePrayerTimes,
} from '../api/queries'
import { highLatOptions, madhabOptions, methodOptions } from '../lib/options'
import type { SettingsView } from '../types'
import { LabeledSelect } from './LabeledSelect'
import { PrayerTimesList } from './PrayerTimesList'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

// Nominatim matches whole words only: wait for a pause long enough to mean the name is typed.
const SEARCH_DELAY_MS = 800

/** City and today's five times, the calculation method, the Asr method, and (far from the equator) the high-latitude rule. */
export function LocationRow({ settings }: { settings: SettingsView }) {
  const [changing, setChanging] = useState(false)
  const [text, setText] = useState('')
  const term = useDebouncedValue(text.trim(), SEARCH_DELAY_MS)
  const search = useCitySearch(term)
  const save = useSaveSettings()
  // "Today" is the date at the user's place, not on this machine.
  const times = usePrayerTimes(
    settings.timezone ? localDateIn(settings.timezone) : null,
  )
  const searchable = term.length >= MIN_SEARCH_LENGTH && term === text.trim()
  const methodLabel = methodOptions().find(
    (option) => option.value === settings.calcMethod,
  )?.label

  const onSelect = (key: string) => {
    const place = search.data?.find((candidate) => candidate.key === key)
    if (!place) {
      return
    }
    save.mutate(
      { location: toLocationInput(place) },
      {
        onSuccess: () => {
          setChanging(false)
          setText('')
        },
      },
    )
  }

  return (
    <SettingsRow title={t('settings.location.title')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 break-words text-sm text-foreground">
          {settings.city ? (
            <>
              {settings.city}
              {t('common.listSeparator')}
              <bdi>{methodLabel}</bdi>
            </>
          ) : (
            t('settings.location.none')
          )}
        </p>
        {changing ? null : (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => setChanging(true)}
          >
            {t('settings.location.change')}
          </Button>
        )}
      </div>

      {settings.timezone ? <PrayerTimesList times={times} /> : null}

      {changing ? (
        <div className="flex flex-col gap-3">
          <CitySearch
            focusOnMount
            value={text}
            onValueChange={setText}
            options={searchable ? search.data : undefined}
            searchable={searchable}
            pending={search.isFetching}
            error={search.isError ? errorMessage(search.error) : undefined}
            onRetry={() => void search.refetch()}
            onSelect={onSelect}
          />
          <Button
            type="button"
            variant="ghost"
            className="h-11 self-start"
            onClick={() => {
              setChanging(false)
              setText('')
            }}
          >
            {t('common.cancel')}
          </Button>
        </div>
      ) : null}

      <LabeledSelect
        label={t('settings.location.method')}
        value={settings.calcMethod}
        options={methodOptions()}
        disabled={save.isPending}
        onChange={(calcMethod) => save.mutate({ calcMethod })}
      />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">
          {t('settings.location.madhab')}
        </span>
        <Segmented
          label={t('settings.location.madhab')}
          options={madhabOptions()}
          value={settings.madhab}
          onValueChange={(madhab) => save.mutate({ madhab })}
        />
      </div>
      {needsHighLatitudeRule(settings.lat) ? (
        <LabeledSelect
          label={t('settings.location.highLat')}
          value={settings.highLatRule}
          options={highLatOptions()}
          disabled={save.isPending}
          onChange={(highLatRule) => save.mutate({ highLatRule })}
        />
      ) : null}
      {save.isError ? <SaveError error={save.error} /> : null}
    </SettingsRow>
  )
}
