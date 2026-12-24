import type { Swatch } from '@tis3a/contracts'
import { SWATCH_BG, SWATCH_CARD, SWATCH_TEXT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'

interface Band {
  key: string
  name: string
  note?: string
  figure?: string
  swatch: Swatch
  minutes: number
}

interface BandsProps {
  bands: Band[]
  /** The pale swatch in place of the full one. */
  isSoft?: boolean
}

/** One block per piece of work, as tall as its share of the time. Short ones keep room for their name. */
export function Bands({ bands, isSoft = false }: BandsProps) {
  return (
    <ul className="m-0 flex min-h-57 list-none flex-col gap-1.5 p-0 lg:min-h-67">
      {bands
        .filter(({ minutes }) => minutes > 0)
        .map((band) => (
          <li
            key={band.key}
            style={{ flexGrow: band.minutes }}
            className={cn(
              'flex min-h-9 basis-0 items-center gap-2 rounded-[14px] px-4.5',
              isSoft
                ? SWATCH_CARD[band.swatch]
                : [SWATCH_BG[band.swatch], SWATCH_TEXT[band.swatch]],
            )}
          >
            <span className="min-w-0 truncate font-medium">{band.name}</span>
            {band.note ? (
              <span className="shrink-0 text-[15px]">{band.note}</span>
            ) : null}
            {band.figure ? (
              <span className="ms-auto shrink-0 text-[15px]">
                {band.figure}
              </span>
            ) : null}
          </li>
        ))}
    </ul>
  )
}
