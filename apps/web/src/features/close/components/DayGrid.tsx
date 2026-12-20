import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { CloseArea } from '../types'

interface DayGridProps {
  /** 48 cells of 30 minutes from local midnight: the area of each, else `null`. */
  cells: (string | null)[]
  areas: CloseArea[]
}

/** "ما بنيته اليوم": the day in 30-minute cells coloured by area, with its legend (FR-02). */
export function DayGrid({ cells, areas }: DayGridProps) {
  const byId = new Map(areas.map((area) => [area.id, area]))
  const shown = areas.filter((area) => cells.includes(area.id))
  const filled = cells.filter((cell) => cell !== null).length
  // Each cell is keyed by the minute it starts at: a fixed slot of the day.
  const slots = cells.map((areaId, index) => ({ minute: index * 30, areaId }))
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">{t('close.dialog.grid')}</p>
      <p className="sr-only">{t('close.dialog.gridLabel', { filled })}</p>
      <div aria-hidden="true" className="flex flex-wrap gap-0.75">
        {slots.map(({ minute, areaId }) => {
          const area = areaId ? byId.get(areaId) : undefined
          return (
            <span
              key={minute}
              className={cn(
                'size-3.5 rounded-[3px]',
                // An archived area keeps its cell filled, in neutral.
                area
                  ? SWATCH_BG[area.swatch]
                  : areaId
                    ? 'bg-muted-foreground'
                    : 'bg-muted',
              )}
            />
          )
        })}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li>{t('close.dialog.legendCell')}</li>
        {shown.map((area) => (
          <li key={area.id} className="flex items-center gap-1.5">
            <Dot swatch={area.swatch} />
            {area.name}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-[3px] bg-muted"
          />
          {t('close.dialog.legendEmpty')}
        </li>
      </ul>
    </div>
  )
}
