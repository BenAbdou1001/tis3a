import { useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Pause, Play } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import {
  EASE_OUT,
  gsap,
  inlineSign,
  inlineStartOrigin,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import { DEMO_DAY, DEMO_POINTS, givePoint } from '../lib/demo'
import type { DemoBlockKind } from '../lib/demo'
import { IntroDay } from './IntroDay'
import { IntroPoints } from './IntroPoints'
import { IntroSession } from './IntroSession'

const SCENES = ['points', 'day', 'session'] as const
// How long each scene stays before the tour moves on by itself (seconds).
const SCENE_SECONDS = [9, 8, 8] as const

/**
 * The first-run intro: three short scenes (the nine points, the day around the prayers, a session landing in the week)
 * that play by themselves. Tapping inside a scene tries it; nothing is saved. "Set my city" or "Skip" leads to the place.
 */
export function IntroStory() {
  const scope = useRef<HTMLElement>(null)
  const [scene, setScene] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [points, setPoints] = useState<readonly number[]>(DEMO_POINTS)
  const [kinds, setKinds] = useState<readonly DemoBlockKind[]>(() =>
    DEMO_DAY.map((block) => block.kind),
  )
  const last = scene === SCENES.length - 1
  const id = SCENES[scene] ?? SCENES[0]

  // Which way the tour is going (1 forward, -1 back), so the next scene enters from the side the last one left by.
  const direction = useRef(1)
  const leaving = useRef(false)

  // The active pill fills over the scene's time; when it is full the next scene starts. Pausing holds the fill.
  const fill = useRef<gsap.core.Tween | null>(null)
  useGSAP(
    () => {
      const next = () => {
        if (!last) {
          go(scene + 1)
        }
      }
      // Pills before this scene are full, after it empty; all fill from where reading starts.
      gsap.set('[data-pill]', {
        transformOrigin: inlineStartOrigin(),
        scaleX: (index: number) => (index < scene ? 1 : 0),
      })
      fill.current = gsap.fromTo(
        `[data-pill="${scene}"]`,
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: SCENE_SECONDS[scene],
          ease: 'none',
          paused: !playing,
          onComplete: next,
        },
      )
      if (!prefersReducedMotion()) {
        // The new scene comes in from the side the tour is heading to, out of a blur.
        gsap.fromTo(
          '[data-stage]',
          {
            x: inlineSign() * direction.current * 56,
            opacity: 0,
            scale: 0.97,
            filter: 'blur(8px)',
          },
          {
            x: 0,
            opacity: 1,
            scale: 1,
            filter: 'blur(0px)',
            duration: 0.55,
            ease: EASE_OUT,
            clearProps: 'filter',
          },
        )
        gsap.from('[data-caption] > *', {
          y: 12,
          opacity: 0,
          duration: 0.45,
          stagger: 0.08,
          delay: 0.1,
          ease: EASE_OUT,
        })
      }
    },
    { scope, dependencies: [scene], revertOnUpdate: true },
  )

  // Moving to another scene: the current one slides out toward where reading goes, blurring, then the next mounts.
  function go(to: number) {
    if (to === scene || to < 0 || to >= SCENES.length || leaving.current) {
      return
    }
    direction.current = to > scene ? 1 : -1
    if (prefersReducedMotion()) {
      setScene(to)
      return
    }
    leaving.current = true
    gsap.to('[data-stage]', {
      x: -inlineSign() * direction.current * 56,
      opacity: 0,
      scale: 0.97,
      filter: 'blur(8px)',
      duration: 0.32,
      ease: 'power2.in',
      onComplete: () => {
        leaving.current = false
        setScene(to)
      },
    })
  }

  // Leaving the tour for the place: everything lifts away, then the place step opens.
  const navigate = useNavigate()
  function toPlace(event: MouseEvent<HTMLAnchorElement>) {
    if (prefersReducedMotion()) {
      return
    }
    event.preventDefault()
    fill.current?.pause()
    gsap.to(scope.current, {
      y: -24,
      opacity: 0,
      filter: 'blur(10px)',
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () =>
        void navigate({ to: '/onboarding', search: { step: 'place' } }),
    })
  }
  useGSAP(
    () => {
      if (playing) {
        fill.current?.play()
      } else {
        fill.current?.pause()
      }
    },
    { dependencies: [playing] },
  )

  // Under reduced motion nothing moves by itself: the scenes wait for "Next" (known in the browser only).
  useGSAP(() => {
    if (prefersReducedMotion()) {
      setPlaying(false)
    }
  })

  // Trying a scene pauses the tour, so the result stays on screen.
  const tryIt = () => setPlaying(false)

  return (
    <section
      ref={scope}
      aria-label={t('onboarding.intro.label')}
      className="flex flex-col gap-6"
    >
      <div className="flex items-center gap-3">
        <ol className="flex flex-1 gap-1.5">
          {SCENES.map((name, index) => (
            <li key={name} className="flex-1">
              <button
                type="button"
                aria-current={index === scene ? 'step' : undefined}
                aria-label={t('onboarding.intro.scene', {
                  current: index + 1,
                  total: SCENES.length,
                  title: t(`onboarding.intro.${name}.title`),
                })}
                onClick={() => go(index)}
                className="group flex h-11 w-full items-center focus-visible:outline-none"
              >
                <span className="relative h-1 w-full overflow-hidden rounded-full bg-muted group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50">
                  <span
                    data-pill={index}
                    // Inline, not a Tailwind scale class: GSAP owns this transform (a class `scale` would multiply it).
                    style={{ transform: 'scaleX(0)' }}
                    className="absolute inset-0 rounded-full bg-foreground"
                  />
                </span>
              </button>
            </li>
          ))}
        </ol>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={
            playing ? t('onboarding.intro.pause') : t('onboarding.intro.play')
          }
          onClick={() => setPlaying((current) => !current)}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </Button>
        <Button asChild variant="ghost" className="h-11 px-3">
          <Link to="/onboarding" search={{ step: 'place' }} onClick={toPlace}>
            {t('onboarding.intro.skip')}
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-8 overflow-hidden rounded-2xl border bg-card p-5 text-card-foreground sm:p-8">
        <div data-stage className="flex flex-col gap-8">
          <div data-caption aria-live="polite" className="flex flex-col gap-2">
            <h1 className="header-md text-foreground">
              {t(`onboarding.intro.${id}.title`)}
            </h1>
            <p className="paragraph-md max-w-prose text-muted-foreground">
              {t(`onboarding.intro.${id}.body`)}
            </p>
          </div>
          <div className="flex min-h-56 items-center">
            {id === 'points' ? (
              <IntroPoints
                key="points"
                points={points}
                onGive={(area) => {
                  tryIt()
                  setPoints((current) => givePoint(current, area))
                }}
              />
            ) : id === 'day' ? (
              <IntroDay
                key="day"
                kinds={kinds}
                onToggle={(block) => {
                  tryIt()
                  setKinds((current) =>
                    current.map((kind, index) =>
                      index === block
                        ? kind === 'focus'
                          ? 'rest'
                          : 'focus'
                        : kind,
                    ),
                  )
                }}
              />
            ) : (
              <IntroSession key="session" />
            )}
          </div>
        </div>
        <p className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
          <span>{t('onboarding.intro.example')}</span>
          {id === 'session' ? null : (
            <span>{t(`onboarding.intro.${id}.hint`)}</span>
          )}
        </p>
      </div>

      <div className="flex justify-end">
        {last ? (
          <Button asChild className="h-11 px-8 text-base">
            <Link to="/onboarding" search={{ step: 'place' }} onClick={toPlace}>
              {t('onboarding.intro.start')}
            </Link>
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-11 px-6"
            onClick={() => go(scene + 1)}
          >
            {t('onboarding.intro.next')}
          </Button>
        )}
      </div>
    </section>
  )
}
