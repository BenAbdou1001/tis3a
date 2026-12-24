import { useState } from 'react'
import { Search } from 'lucide-react'
import { LabeledSelect } from '@/shared/components/common/LabeledSelect'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import { CitySearch } from '@/shared/components/common/CitySearch'
import { Button } from '@/shared/components/ui/button'
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value'
import { useSmoothHeight } from '@/shared/hooks/use-smooth-height'
import { errorMessage, t } from '@/shared/i18n/t'
import { needsHighLatitudeRule, toLocationInput } from '../api/mappers'
import { useSaveSettings } from '../api/mutations'
import { MIN_SEARCH_LENGTH, useCitySearch } from '../api/queries'
import { highLatOptions, madhabOptions, methodOptions } from '../lib/options'
import type { SettingsView } from '../types'
import { SaveError } from './SaveError'
import { SettingsRow } from './SettingsRow'

// Nominatim matches whole words only: wait for a pause long enough to mean the name is typed.
const SEARCH_DELAY_MS = 800

/** City, the calculation method, the Asr method, and (far from the equator) the high-latitude rule. */
export function LocationRow({ settings }: { settings: SettingsView }) {
  const [changing, setChanging] = useState(false)
  const [text, setText] = useState('')
  const city = useSmoothHeight<HTMLDivElement>()
  const term = useDebouncedValue(text.trim(), SEARCH_DELAY_MS)
  const search = useCitySearch(term)
  const save = useSaveSettings()
  const searchable = term.length >= MIN_SEARCH_LENGTH && term === text.trim()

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
      <div ref={city}>
        {changing ? (
          <div className="flex animate-in fade-in-0 flex-col gap-3 px-5 py-4 sm:px-8">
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
        ) : (
          <SettingsItem label={t('settings.location.city')}>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-between bg-transparent px-3 font-normal shadow-xs sm:w-72"
              onClick={() => setChanging(true)}
            >
              <span className="min-w-0 truncate">
                <span className="sr-only">{t('settings.location.change')}</span>{' '}
                {settings.city ?? t('settings.location.none')}
              </span>
              <Search aria-hidden="true" className="opacity-50" />
            </Button>
          </SettingsItem>
        )}
      </div>

      <LabeledSelect
        label={t('settings.location.method')}
        value={settings.calcMethod}
        options={methodOptions()}
        disabled={save.isPending}
        onChange={(calcMethod) => save.mutate({ calcMethod })}
      />
      <LabeledSelect
        label={t('settings.location.madhab')}
        value={settings.madhab}
        options={madhabOptions()}
        disabled={save.isPending}
        onChange={(madhab) => save.mutate({ madhab })}
      />
      {needsHighLatitudeRule(settings.lat) ? (
        <LabeledSelect
          label={t('settings.location.highLat')}
          value={settings.highLatRule}
          options={highLatOptions()}
          disabled={save.isPending}
          onChange={(highLatRule) => save.mutate({ highLatRule })}
        />
      ) : null}
      {save.isError ? (
        <div className="px-5 sm:px-8 py-4">
          <SaveError error={save.error} />
        </div>
      ) : null}
    </SettingsRow>
  )
}
