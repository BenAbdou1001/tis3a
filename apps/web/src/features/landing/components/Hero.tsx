import { BrandMark } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import { Container } from './Container'
import { StartLink } from './StartLink'

export function Hero() {
  return (
    <section
      aria-labelledby="landing-title"
      className="relative overflow-hidden"
    >
      <Container className="relative z-10 pt-6 pb-10 md:pt-16 md:pb-28">
        <div className="flex max-w-[40rem] flex-col gap-6 md:gap-8">
          <h1
            id="landing-title"
            className="text-[3.5rem] leading-[1.3] font-extrabold tracking-tight text-balance md:text-[5.5rem] lg:text-[clamp(4.5rem,15vh,8.5rem)] lg:leading-[1.25]"
          >
            {t('landing.brand.tagline')}
          </h1>
          <p className="text-xl leading-relaxed font-light text-foreground/80 md:text-3xl md:leading-relaxed">
            {t('landing.hero.sentence')}
          </p>
          <div>
            <StartLink />
          </div>
          <p className="font-num text-xs tracking-[0.3em] text-balance text-muted-foreground">
            {t('landing.brand.latin')}
          </p>
        </div>
      </Container>
      {/* The mark, cropped by the edge: decoration only. */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-64 overflow-hidden md:h-80 xl:absolute xl:inset-y-0 xl:end-0 xl:h-auto xl:w-1/2"
      >
        <BrandMark className="landing-mark absolute -end-24 -top-12 size-[28rem] text-foreground xl:-end-64 xl:top-8 xl:size-[51rem]" />
      </div>
    </section>
  )
}
