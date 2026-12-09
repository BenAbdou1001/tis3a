import { t } from '@/shared/i18n/t'
import { Container } from './Container'
import { DayStrip } from './DayStrip'

export function DaySection() {
  return (
    <section aria-labelledby="day-title" className="border-t border-border">
      <Container className="py-16 md:py-28">
        <h2
          id="day-title"
          className="max-w-[48rem] text-[2rem] leading-[1.4] font-bold text-balance md:text-[4.25rem] md:leading-[1.35]"
        >
          {t('landing.day.title')}
        </h2>
        <p className="mt-5 max-w-[38rem] text-lg leading-loose text-foreground/80 md:text-xl">
          {t('landing.day.body')}
        </p>
        <DayStrip />
      </Container>
    </section>
  )
}
