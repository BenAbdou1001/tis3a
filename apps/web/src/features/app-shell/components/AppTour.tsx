import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Button } from '@/shared/components/ui/button'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/shared/components/ui/popover'
import { t } from '@/shared/i18n/t'
import { useTourStore } from '@/shared/stores/tour-store'
import { useSpotlight } from '../hooks/use-spotlight'

/** What each step points at (`data-tour`), in order; `opens`: the page its control leads to, which ends the step. */
const STEPS = [
  { id: 'areas' },
  { id: 'period' },
  { id: 'add' },
  { id: 'week', opens: '/week' },
  { id: 'points' },
  { id: 'insights' },
] as const satisfies readonly { id: string; opens?: string }[]

/**
 * The tour after onboarding, on the real app: a light on one control and a card that explains it. Nothing is blocked:
 * the control can be tried on the spot, and the tour steps aside for what it opens. A step whose control is not on
 * the page waits until it is.
 */
export function AppTour() {
  const { step, setStep } = useTourStore()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const current = step === null ? undefined : STEPS[step]
  const { light, target } = useSpotlight(current?.id)
  const opens = current && 'opens' in current ? current.opens : undefined

  useEffect(() => {
    if (step !== null && opens === pathname) {
      setStep(step + 1)
    }
  }, [step, opens, pathname, setStep])

  if (step === null || !current) {
    return null
  }
  const isLast = step === STEPS.length - 1
  const end = () => {
    setStep(null)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }
  const next = () => {
    if (isLast) {
      end()
    } else if (opens) {
      void navigate({ to: opens })
    } else {
      setStep(step + 1)
    }
  }

  return (
    <>
      <div
        ref={light}
        aria-hidden="true"
        className="pointer-events-none fixed z-40 opacity-0 shadow-[0_0_0_200vmax_black] ring-2 shadow-black/50 ring-primary transition-opacity duration-(--motion-move)"
      />
      {/* Keyed: each step's card opens at its own control and takes the focus. */}
      <Popover key={current.id} open={Boolean(target)} onOpenChange={end}>
        <PopoverAnchor virtualRef={{ current: target ?? null }} />
        <PopoverContent
          data-tour-card
          sideOffset={16}
          collisionPadding={16}
          updatePositionStrategy="always"
          aria-labelledby="tour-title"
          aria-describedby="tour-text"
          className="z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-4 rounded-2xl p-5 motion-reduce:animate-none"
          onInteractOutside={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <div className="flex flex-col gap-1.5">
            <h2 id="tour-title" className="text-lg font-medium">
              {t(`tour.${current.id}.title`)}
            </h2>
            <p id="tour-text" className="text-sm text-muted-foreground">
              {t(`tour.${current.id}.text`)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button className="min-h-11 px-5" onClick={next}>
              {t(isLast ? 'tour.finish' : 'tour.next')}
            </Button>
            {isLast ? null : (
              <Button variant="ghost" className="min-h-11" onClick={end}>
                {t('tour.skip')}
              </Button>
            )}
            <span className="ms-auto text-sm text-muted-foreground">
              {t('tour.step', { current: step + 1, total: STEPS.length })}
            </span>
          </div>
        </PopoverContent>
      </Popover>
    </>
  )
}
