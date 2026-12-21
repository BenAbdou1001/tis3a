import type { CSSProperties } from 'react'
import { toMarks, toStrip } from '../api/mappers'
import { t } from '@/shared/i18n/t'
import { EXAMPLE_DAY, EXAMPLE_PRAYERS } from '../lib/example-day'
import type { DayKind } from '../types'

const segments = toStrip(EXAMPLE_DAY)
const marks = toMarks(EXAMPLE_PRAYERS)

const SEGMENT_CLASS: Record<DayKind, string> = {
  focus: 'bg-primary',
  rest: 'bg-muted',
  gap: 'bg-transparent',
}

// A function, not a constant: labels follow the language of each render (the server renders both).
const summary = () =>
  `${t('landing.day.summary')} ${marks
    .map((mark) => `${t(`prayers.${mark.id}`)} ${mark.time}`)
    .join(t('common.listSeparator'))}.`

// One example day: ten blocks and five prayer gaps. The figure carries the text alternative; its drawing is hidden.
export function DayStrip() {
  return (
    <figure aria-label={summary()} className="landing-strip mt-10 md:mt-14">
      {/* Wide screens (lg): names and times sit above the gaps they belong to. */}
      <div aria-hidden="true" className="relative hidden h-[4.5rem] lg:block">
        {marks.map((mark) => (
          <div
            key={mark.id}
            style={{ insetInlineStart: `${mark.offset}%` }}
            className="absolute top-0 flex -translate-x-1/2 flex-col items-center gap-0.5 rtl:translate-x-1/2"
          >
            <span className="text-[0.9375rem] font-semibold">
              {t(`prayers.${mark.id}`)}
            </span>
            <span className="font-num text-sm text-muted-foreground">
              {mark.time}
            </span>
            <span className="h-2.5 w-px bg-foreground" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="flex h-20 gap-0.5 md:h-28">
        {segments.map((segment, index) => (
          <div
            key={segment.start}
            style={{ flexGrow: segment.grow, '--i': index } as CSSProperties}
            className={`landing-strip-block min-w-0 basis-0 rounded-sm ${SEGMENT_CLASS[segment.kind]}`}
          />
        ))}
      </div>
      {/* Narrower screens: five columns under the strip. */}
      <ul
        aria-hidden="true"
        className="mt-3 grid grid-cols-5 gap-1 text-center lg:hidden"
      >
        {marks.map((mark) => (
          <li key={mark.id} className="flex flex-col items-center gap-0.5">
            <span className="text-[0.8125rem] font-semibold">
              {t(`prayers.${mark.id}`)}
            </span>
            <span className="font-num text-xs text-muted-foreground">
              {mark.time}
            </span>
          </li>
        ))}
      </ul>
      <figcaption
        aria-hidden="true"
        className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground"
      >
        <span className="flex items-center gap-2">
          <span className="size-3.5 rounded-sm bg-primary" />
          {t('landing.day.legend.focus')}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3.5 rounded-sm bg-muted" />
          {t('landing.day.legend.rest')}
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3.5 rounded-sm border border-dashed border-muted-foreground" />
          {t('landing.day.legend.gap')}
        </span>
        <span>{t('landing.day.example')}</span>
      </figcaption>
    </figure>
  )
}
