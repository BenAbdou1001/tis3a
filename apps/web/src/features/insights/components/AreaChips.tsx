import type { InsightsAreaDto } from '@tis3a/contracts'
import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { SWATCH_CARD } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'

interface AreaChipsProps {
  areas: InsightsAreaDto[]
  active: string | undefined
  onChange: (areaId: string) => void
}

/** Every area of the period, to put on the card. */
export function AreaChips({ areas, active, onChange }: AreaChipsProps) {
  return (
    <fieldset className="-mx-5 mb-3 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:mb-1 lg:flex-wrap lg:overflow-visible lg:px-0">
      <legend className="sr-only">{t('insights.area.choose')}</legend>
      {areas.map((area) => (
        <button
          key={area.areaId}
          type="button"
          aria-pressed={area.areaId === active}
          onClick={() => onChange(area.areaId)}
          className={cn(
            'flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-pressed:font-medium',
            area.areaId === active
              ? SWATCH_CARD[area.swatch]
              : 'hover:bg-background',
          )}
        >
          <Dot swatch={area.swatch} />
          <span className="max-w-48 truncate">{area.name}</span>
        </button>
      ))}
    </fieldset>
  )
}
