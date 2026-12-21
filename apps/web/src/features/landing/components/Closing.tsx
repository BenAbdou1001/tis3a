import { useRef } from 'react'
import { BrandMark } from '@/shared/components/common/BrandMark'
import { t } from '@/shared/i18n/t'
import {
  EASE_OUT,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { Container } from './Container'
import { StartLink } from './StartLink'

/** Clarity: everything the story showed folds into the mark, its stem drops in (the week passing), and one action. */
export function Closing() {
  const scope = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return
      }
      const tl = gsap.timeline({
        defaults: { ease: EASE_OUT },
        scrollTrigger: { trigger: scope.current, start: 'top 70%', once: true },
      })
      tl.from('[data-closing-mark] path', {
        opacity: 0,
        scale: 0.6,
        transformOrigin: '50% 50%',
        duration: 0.45,
        stagger: 0.05,
      })
        .from(
          '[data-closing-mark] line',
          { scaleY: 0, transformOrigin: '50% 0%', duration: 0.5 },
          '-=0.1',
        )
        .from(
          '[data-closing-mark] circle',
          {
            scale: 0,
            transformOrigin: '50% 50%',
            duration: 0.35,
            ease: 'back.out(2)',
          },
          '-=0.3',
        )
        .from(
          '[data-closing-line]',
          { y: 16, opacity: 0, duration: 0.5, stagger: 0.08 },
          '-=0.4',
        )
    },
    { scope },
  )

  return (
    <section
      ref={scope}
      aria-labelledby="closing-title"
      className="bg-primary text-primary-foreground"
    >
      <Container className="flex flex-col items-start gap-8 py-20 md:flex-row md:items-center md:justify-between md:py-32">
        <div className="flex max-w-[40rem] flex-col items-start gap-6">
          <h2
            id="closing-title"
            data-closing-line
            className="text-[2.25rem] leading-[1.35] font-bold text-balance md:text-[4rem] md:leading-[1.3]"
          >
            {t('landing.closing.title')}
          </h2>
          <p
            data-closing-line
            className="max-w-[30rem] text-lg leading-loose md:text-xl"
          >
            {t('landing.closing.body')}
          </p>
          <div data-closing-line>
            <StartLink onLapis />
          </div>
        </div>
        {/* On lapis the mark is white and its dot ink (ui-brand.md §5). */}
        <span data-closing-mark className="shrink-0">
          <BrandMark className="size-40 text-primary-foreground md:size-64 [&_circle]:fill-foreground" />
        </span>
      </Container>
    </section>
  )
}
