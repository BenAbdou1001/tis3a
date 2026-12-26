import type { Swatch } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import { SWATCH_INK } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import {
  SKY_BOX,
  doneAt,
  skyArc,
  skyAt,
  skyHours,
  skyPoint,
} from '@/shared/lib/sky'
import type { SkyDay } from '@/shared/lib/sky'

interface DaySkyProps {
  day: SkyDay
  areas: readonly { id: string; swatch: Swatch }[]
  /** The minute the sun stands at; before the day no sun yet, past its end the moon. */
  minute: number
  /** 1 runs left to right, -1 right to left. */
  sign: number
  /** The names of the prayers around the arc. */
  labels: boolean
  /** The sessions are only planned: all of them show, faint, and so do the prayers to come. */
  ahead?: boolean
}

/** The day as a sky: the arc from Fajr to Isha, each session a line in its area's colour. The words beside it say the same. */
export function DaySky({
  day,
  areas,
  minute,
  sign,
  labels,
  ahead = false,
}: DaySkyProps) {
  const hours = skyHours(day)
  const over = minute >= hours.to
  const sun = skyPoint(skyAt(Math.min(minute, hours.to), hours), sign)
  return (
    <svg
      aria-hidden="true"
      data-sky
      viewBox={SKY_BOX}
      className="w-full overflow-visible"
    >
      <path
        d={skyArc(0, 1, sign)}
        fill="none"
        strokeWidth={3}
        className="stroke-current opacity-20"
      />
      {day.sessions.map((session) => {
        const done = ahead ? 1 : doneAt(session, minute)
        const area = areas.find((entry) => entry.id === session.areaId)
        return done > 0 ? (
          <path
            key={`${session.start}-${session.areaId}`}
            data-sky-session={session.start}
            d={skyArc(
              skyAt(session.start, hours),
              skyAt(session.start + session.minutes * done, hours),
              sign,
            )}
            fill="none"
            strokeWidth={28}
            strokeLinecap="round"
            className={cn(
              'stroke-current',
              ahead && 'opacity-45',
              // An archived area keeps its line, in neutral.
              area ? SWATCH_INK[area.swatch] : 'text-muted-foreground',
            )}
          />
        ) : null
      })}
      {day.prayers.map((prayer) => {
        const at = skyAt(prayer.minute, hours)
        const reached = minute >= prayer.minute
        return (
          <g
            key={prayer.name}
            className={cn(
              'transition-opacity duration-500',
              reached ? 'opacity-100' : ahead ? 'opacity-45' : 'opacity-0',
            )}
          >
            <g transform={`translate(${skyPoint(at, sign)})`}>
              <circle
                r={8}
                data-sky-prayer={prayer.name}
                className="fill-current"
              />
            </g>
            {labels ? (
              <g
                transform={`translate(${-sign * Math.cos(Math.PI * at) * 98} ${-Math.sin(Math.PI * at) * 60}) translate(${skyPoint(at, sign)})`}
                textAnchor="middle"
                className="fill-current text-[40px] font-medium sm:text-[26px] lg:text-[17px]"
              >
                <text>{t(`prayers.${prayer.name}`)}</text>
                <text
                  dy="1.3em"
                  className="hidden font-num text-[0.85em] font-normal opacity-65 sm:inline"
                >
                  {hm(prayer.minute)}
                </text>
              </g>
            ) : null}
          </g>
        )
      })}
      <g transform={`translate(${sun})`}>
        <circle
          r={27}
          data-sun
          className={cn(
            'fill-primary transition-opacity duration-500',
            (over || minute < hours.from) && 'opacity-0',
          )}
        />
        <g
          className={cn(
            'transition-opacity duration-500',
            !over && 'opacity-0',
          )}
        >
          <circle r={34} className="fill-background" />
          <path
            d="M-7 -26 A27 27 0 1 0 26 7 A21 21 0 0 1 -7 -26 Z"
            className="fill-foreground"
          />
        </g>
      </g>
    </svg>
  )
}
