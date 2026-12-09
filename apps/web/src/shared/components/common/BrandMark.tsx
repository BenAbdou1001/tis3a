import { t } from '@/shared/i18n/t'

// The tis3a mark (docs/brand/logo/tis3a-mark-ink.svg): nine ring segments = the week in nine slices, the stem makes
// the Arabic ٩ and the Latin 9 one shape, and the lapis dot is the only colour. Ink follows the text colour.
export const MARK_SEGMENTS: readonly string[] = [
  'M45.04686529676806,14.022842682035414 A24 24 0 0 1 58.6102742962093,18.959519833010354',
  'M60.21416498277584,20.30534391655702 A24 24 0 0 1 67.4311041708784,32.80544926548553',
  'M67.79467667297145,34.86737138671876 A24 24 0 0 1 65.28825999627733,49.08196671764081',
  'M64.24139469950926,50.89519060032377 A24 24 0 0 1 53.18440237676216,60.17310878027088',
  'M51.21693918810256,60.889206817957444 A24 24 0 0 1 36.78306081189744,60.889206817957444',
  'M34.81559762323785,60.17310878027088 A24 24 0 0 1 23.75860530049075,50.89519060032378',
  'M22.711740003722685,49.081966717640825 A24 24 0 0 1 20.205323327028548,34.86737138671877',
  'M20.568895829121598,32.80544926548554 A24 24 0 0 1 27.785835017224148,20.305343916557028',
  'M29.3897257037907,18.95951983301036 A24 24 0 0 1 42.95313470323193,14.022842682035414',
]

interface BrandMarkProps {
  className?: string
  /** Accessible name; omit when a visible wordmark sits next to the mark. */
  title?: string
}

export function BrandMark({ className, title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {MARK_SEGMENTS.map((d) => (
        <path
          key={d}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={11}
        />
      ))}
      <line
        x1={68}
        y1={42}
        x2={68}
        y2={86}
        stroke="currentColor"
        strokeWidth={11}
        strokeLinecap="round"
      />
      <circle cx={44} cy={38} r={6.5} className="fill-primary" />
    </svg>
  )
}

/** Mark + Arabic wordmark (تسعة), as on the brand board. */
export function BrandLockup({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ''}`}>
      <BrandMark className="size-8" />
      <span className="text-xl font-bold leading-none">{t('brand.name')}</span>
    </span>
  )
}
