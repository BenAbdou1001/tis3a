import { useRef } from 'react'
import type { ComponentType } from 'react'
import { t } from '@/shared/i18n/t'
import {
  Draggable,
  EASE_OUT,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { cn } from '@/shared/lib/utils'
import { DISTRACTIONS } from '../lib/story'
import type { DistractionId } from '../lib/story'
import { Container } from './Container'
import {
  Alerts,
  Book,
  Call,
  Clock,
  Deadline,
  Gym,
  Mail,
  Meeting,
  Report,
} from './Distractions'
import { StartLink } from './StartLink'

const DRAWING: Record<DistractionId, ComponentType> = {
  mail: Mail,
  deadline: Deadline,
  meeting: Meeting,
  report: Report,
  gym: Gym,
  book: Book,
  call: Call,
  alerts: Alerts,
  clock: Clock,
}

/**
 * The opening is the problem: the promise sits among everything that pulls at attention. The pulls drift while the
 * page rests, the visitor can throw them out of the way, and scrolling clears them for the story.
 */
export function Hero() {
  const scope = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const root = scope.current
      if (!root) {
        return
      }
      const reduced = prefersReducedMotion()
      // Throwing a pull aside: drag with momentum, kept inside the hero. The outer box moves, the drawing floats.
      Draggable.create('[data-drag]', {
        bounds: root,
        inertia: !reduced,
        edgeResistance: 0.7,
        zIndexBoost: true,
        onPress() {
          gsap.to(this.target, { scale: 1.08, duration: 0.2 })
        },
        onRelease() {
          gsap.to(this.target, { scale: 1, duration: 0.3 })
        },
      })
      if (!reduced) {
        gsap
          .timeline({ defaults: { ease: EASE_OUT } })
          .from('[data-hero-line]', {
            y: 24,
            opacity: 0,
            duration: 0.7,
            stagger: 0.1,
          })
          .from(
            '[data-float]',
            {
              opacity: 0,
              scale: 0.4,
              duration: 0.7,
              ease: 'back.out(1.8)',
              stagger: { each: 0.07, from: 'random' },
            },
            0.15,
          )
        // Each pull floats on its own rhythm: restless, never in step.
        gsap.utils
          .toArray<HTMLElement>('[data-float]')
          .forEach((node, index) => {
            gsap.to(node, {
              y: index % 2 ? 12 : -12,
              rotation: `+=${index % 3 === 0 ? 4 : -4}`,
              duration: 2.4 + (index % 4) * 0.5,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
            })
          })
        // The clock runs too fast: a full turn every four seconds.
        gsap.to('[data-hand]', {
          rotation: 360,
          svgOrigin: '48 48',
          duration: 4,
          ease: 'none',
          repeat: -1,
        })
      }
      // Scrolling away clears them; the headline stays put.
      gsap.to('[data-pulls]', {
        scale: 1.2,
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      })
    },
    { scope },
  )

  return (
    <section
      ref={scope}
      aria-labelledby="landing-title"
      className="relative overflow-clip"
    >
      {/* Decoration only: the headline carries the meaning. */}
      <div
        data-pulls
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none"
      >
        {DISTRACTIONS.map((item) => {
          const Drawing = DRAWING[item.id]
          return (
            <div
              key={item.id}
              data-drag
              style={{
                top: `${item.top}%`,
                insetInlineStart: `${item.start}%`,
              }}
              className={cn(
                'pointer-events-auto absolute size-16 cursor-grab touch-none text-foreground active:cursor-grabbing sm:size-20 lg:size-24',
                item.wide ? 'hidden sm:block' : '',
              )}
            >
              <div
                data-float
                style={{ rotate: `${item.r}deg` }}
                className="size-full"
              >
                <Drawing />
              </div>
            </div>
          )
        })}
      </div>
      <Container className="pointer-events-none relative flex min-h-[calc(100svh-72px)] flex-col items-center justify-center gap-6 py-28 text-center md:min-h-[calc(100svh-88px)] md:gap-8">
        <h1
          id="landing-title"
          data-hero-line
          className="pointer-events-auto max-w-[48rem] text-[3.25rem] leading-[1.3] font-extrabold tracking-tight text-balance md:text-[5.5rem] lg:text-[clamp(4.5rem,13vh,7.5rem)] lg:leading-[1.25]"
        >
          {t('landing.brand.tagline')}
        </h1>
        <p
          data-hero-line
          className="pointer-events-auto max-w-[34rem] text-lg leading-relaxed font-light text-foreground/80 md:text-2xl md:leading-relaxed"
        >
          {t('landing.hero.sentence')}
        </p>
        <div data-hero-line className="pointer-events-auto">
          <StartLink />
        </div>
        <p
          data-hero-line
          className="pointer-events-auto text-sm text-muted-foreground"
        >
          {t('landing.hero.hint')}
        </p>
      </Container>
    </section>
  )
}
