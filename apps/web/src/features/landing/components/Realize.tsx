import { useRef } from 'react'
import { t } from '@/shared/i18n/t'
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/motion'
import { Container } from './Container'

/**
 * Awareness, told in type only: the sentence lights up word by word as it is read (scrolled), and its full stop
 * turns into the lapis dot, the one intention the nine points will gather around.
 */
export function Realize() {
  const scope = useRef<HTMLElement>(null)
  const title = t('landing.story.realize.title').replace(/\.$/, '')

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return
      }
      const tl = gsap.timeline({
        scrollTrigger: {
          // Measured on the text, not the section: all of it is lit by the time it stands mid-screen.
          trigger: '#realize-title',
          start: 'top 85%',
          endTrigger: '[data-realize-body]',
          end: 'bottom 75%',
          scrub: 0.5,
        },
      })
      tl.fromTo(
        '[data-word]',
        { opacity: 0.12 },
        { opacity: 1, stagger: 0.2, duration: 0.4, ease: 'none' },
      )
        .from(
          '[data-stop]',
          { scale: 0, duration: 0.3, ease: 'back.out(3)' },
          '>-0.1',
        )
        .from('[data-realize-body]', { opacity: 0, y: 20, duration: 0.5 })
    },
    { scope },
  )

  return (
    <section
      ref={scope}
      aria-labelledby="realize-title"
      className="border-t border-border bg-background text-foreground"
    >
      <Container className="flex flex-col gap-10 pt-32 pb-16 md:pt-48 md:pb-20">
        <h2
          id="realize-title"
          className="max-w-[60rem] text-[2.75rem] leading-[1.35] font-extrabold text-balance md:text-[5.5rem] md:leading-[1.25]"
        >
          {title.split(' ').map((word, index, words) => (
            // Keyed by where the word starts in the sentence.
            <span key={words.slice(0, index).join(' ').length} data-word>
              {index > 0 ? ' ' : null}
              {word}
            </span>
          ))}
          <span
            data-stop
            aria-hidden="true"
            className="inline-block size-[0.22em] rounded-full bg-primary align-baseline"
          />
          <span className="sr-only">.</span>
        </h2>
        <p
          data-realize-body
          className="max-w-[36rem] text-xl leading-loose text-foreground/80 md:text-2xl md:leading-loose"
        >
          {t('landing.story.realize.body')}
        </p>
      </Container>
    </section>
  )
}
