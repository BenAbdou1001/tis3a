import { NineRing } from '@/shared/components/common/NineRing'
import { t } from '@/shared/i18n/t'
import { SOON_ID } from '../lib/anchors'
import { EXAMPLE_PRAYERS } from '../lib/example-day'
import { Container } from './Container'
import { StartLink } from './StartLink'

// Dots stay at 18 % of the foreground so white text keeps AA contrast on the lapis field. The fade is physical on
// purpose: dots are strongest at the left edge (the empty side in RTL) and thin out toward the text column.
const HALFTONE =
  '[background-image:radial-gradient(circle,color-mix(in_oklab,var(--primary-foreground)_18%,transparent)_2px,transparent_2.5px)] [background-size:20px_20px] [mask-image:linear-gradient(to_right,black,transparent_80%)]'

// Dot weights for the three area rows: the ring is one colour, so the rows step down in strength.
const DOT_CLASS = [
  'bg-primary-foreground',
  'bg-primary-foreground/70',
  'bg-primary-foreground/40',
] as const

// The closing moment of the example day: Isha closes it, Fajr opens the next focus. Same times as the strip.
const timeOf = (id: 'isha' | 'fajr') =>
  EXAMPLE_PRAYERS.find((prayer) => prayer.id === id)?.time

// The three example areas and their points (they total the nine of the ring).
const AREAS = [
  { id: 'work', points: 4 },
  { id: 'study', points: 3 },
  { id: 'sport', points: 2 },
] as const

const MOMENTS = [
  {
    prayer: t('prayers.isha'),
    note: t('landing.close.moments.close'),
    time: timeOf('isha'),
  },
  {
    prayer: t('prayers.fajr'),
    note: t('landing.close.moments.next'),
    time: timeOf('fajr'),
  },
] as const

export function WeekSection() {
  return (
    <section
      aria-labelledby="week-title"
      className="relative overflow-clip bg-primary text-primary-foreground"
    >
      <div aria-hidden="true" className={`absolute inset-0 ${HALFTONE}`} />
      <Container className="relative py-16 md:py-28">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-24">
          <div className="max-w-[34rem]">
            <h2
              id="week-title"
              className="text-[2rem] leading-[1.4] font-bold text-balance md:text-[4.25rem] md:leading-[1.35]"
            >
              {t('landing.week.title')}
            </h2>
            <p className="mt-5 text-lg leading-loose text-pretty md:text-xl">
              {t('landing.week.body')}
            </p>
          </div>
          <div className="flex items-center gap-8 md:gap-10">
            <div className="landing-ring relative size-40 shrink-0 md:size-52">
              <NineRing
                value={9}
                label={t('common.ringLabel', { filled: 9 })}
                className="size-full"
              />
              <span
                aria-hidden="true"
                className="font-num absolute inset-0 flex items-center justify-center text-3xl font-medium md:text-4xl"
              >
                9<span className="opacity-70">/9</span>
              </span>
            </div>
            <ul className="flex min-w-36 flex-1 flex-col">
              {AREAS.map((area, index) => (
                <li
                  key={area.id}
                  className="flex h-14 items-center gap-3 border-b border-primary-foreground/30 text-lg last:border-b-0"
                >
                  <span
                    aria-hidden="true"
                    className={`size-3 rounded-full ${DOT_CLASS[index]}`}
                  />
                  <span className="flex-1">
                    {t(`landing.week.areas.${area.id}`)}
                  </span>
                  <span>{area.points}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-12 border-t border-primary-foreground/40 pt-12 md:mt-24 md:pt-16 lg:flex-row lg:items-center lg:justify-between lg:gap-24">
          <div className="flex flex-col items-start gap-5">
            <h2 className="max-w-[48rem] text-[2rem] leading-[1.4] font-bold text-balance md:text-[4.25rem] md:leading-[1.35]">
              {t('landing.close.title')}
            </h2>
            <p className="max-w-[34rem] text-lg leading-loose text-pretty md:text-xl">
              {t('landing.close.body')}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-5">
              <StartLink onLapis />
              <p
                id={SOON_ID}
                tabIndex={-1}
                className="inline-flex min-h-8 items-center rounded-full bg-accent px-3.5 text-[0.9375rem] font-medium text-accent-foreground outline-none focus:ring-[3px] focus:ring-primary-foreground"
              >
                {t('landing.close.soon')}
              </p>
            </div>
          </div>
          {/* Echo of the example day's last and first prayer; decoration, the strip above carries the same times. */}
          <div aria-hidden="true" className="hidden shrink-0 lg:block lg:w-80">
            <ul className="flex flex-col">
              {MOMENTS.map((moment) => (
                <li
                  key={moment.prayer}
                  className="flex items-center justify-between gap-6 border-b border-primary-foreground/30 py-6 last:border-b-0"
                >
                  <span className="flex flex-col gap-1">
                    <span className="text-xl font-semibold">
                      {moment.prayer}
                    </span>
                    <span className="text-base">{moment.note}</span>
                  </span>
                  <span className="font-num text-6xl font-medium">
                    {moment.time}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm">{t('landing.day.example')}</p>
          </div>
        </div>
      </Container>
    </section>
  )
}
