import type { ShareFormat } from '@tis3a/contracts'
import { BrandMark } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import { fullDate } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { ringPaths } from '../lib/card'
import type { CardFigures, CloseDay } from '../types'

interface ShareCardProps {
  format: ShareFormat
  date: string
  figures: CardFigures
  day: Pick<CloseDay, 'sessions' | 'prayers'>
}

// The server card is 1080 px wide; the preview is 260 (story) or 300 (post): same layout, scaled.
const SIZES = {
  story: { width: 260, ring: 183 },
  post: { width: 300, ring: 167 },
} as const

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      {/* Geist Mono as the image sets it; "6 يوم" reads right to left, "86%" left to right (A5.2 `stat`). */}
      <span dir="auto" className="font-mono text-base">
        {value}
      </span>
      <span className="text-[9px] text-muted-foreground">{label}</span>
    </div>
  )
}

/** The live preview of the share image (FR-04): the server's card (A5.2), always in the light theme. */
export function ShareCard({ format, date, figures, day }: ShareCardProps) {
  const { width, ring } = SIZES[format]
  const paths = ringPaths(day.sessions, day.prayers, ring)
  const { streak } = figures
  return (
    <figure
      aria-label={t('close.share.preview')}
      style={{ width }}
      className={cn(
        'theme-light flex max-w-full flex-col items-center justify-between rounded-xl border bg-background p-6 text-foreground',
        format === 'story' ? 'aspect-[9/16]' : 'aspect-[3/4]',
      )}
    >
      <div className="flex w-full items-center justify-between">
        <BrandMark className="size-7" title={t('brand.name')} />
        <span className="text-[10px] text-muted-foreground">
          {fullDate(date)}
        </span>
      </div>
      <div
        className="relative flex items-center justify-center"
        style={{ width: ring, height: ring }}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${ring} ${ring}`}
          className="absolute inset-0"
        >
          <circle
            cx={paths.centre}
            cy={paths.centre}
            r={paths.radius}
            fill="none"
            strokeWidth={paths.stroke}
            className="stroke-border"
          />
          {paths.arcs.map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              strokeWidth={paths.stroke}
              className="stroke-primary"
            />
          ))}
          {paths.ticks.map((d) => (
            <path
              key={d}
              d={d}
              strokeWidth={paths.stroke / 6}
              className="stroke-foreground"
            />
          ))}
        </svg>
        <div className="flex flex-col items-center gap-1">
          <span className="font-num text-3xl">{figures.hours}</span>
          <span className="text-[10px] text-muted-foreground">
            {t('close.share.focusHours')}
          </span>
        </div>
      </div>
      <div className="flex w-full justify-around">
        <Stat
          value={String(figures.sessions)}
          label={t('close.share.sessions')}
        />
        {streak ? (
          <>
            <Stat
              value={`${streak.days} ${t('close.share.day')}`}
              label={`${t('close.share.streak')} · ${streak.habitName}`}
            />
            <Stat
              value={`${streak.percent}%`}
              label={t('close.share.consistency')}
            />
          </>
        ) : null}
      </div>
      {figures.note ? (
        <p className="text-center text-xs leading-normal font-bold">
          {figures.note}
        </p>
      ) : null}
    </figure>
  )
}
