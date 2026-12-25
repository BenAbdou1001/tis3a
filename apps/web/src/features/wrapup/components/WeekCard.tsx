import { useState } from 'react'
import { GuideBar } from '@/shared/components/common/GuideBar'
import { GuideDot } from '@/shared/components/common/GuideDot'
import { GuideLater } from '@/shared/components/common/GuideLater'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { t } from '@/shared/i18n/t'
import {
  EASE_OUT,
  gsap,
  prefersReducedMotion,
  useGSAP,
} from '@/shared/lib/motion'
import type { LastRing } from '../types'
import { WeekSharePanel } from './WeekSharePanel'

interface WeekCardProps {
  weekStart: string
  ring: LastRing | null
  guided: boolean
  onLeave: () => void
}

/** The end of the wrap-up: the ring of the plan becomes the share image of the week. */
export function WeekCard({ weekStart, ring, guided, onLeave }: WeekCardProps) {
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  const [used, setUsed] = useState(false)

  useGSAP(
    () => {
      const card = root?.querySelector('figure')
      if (!root || !card || !ring || prefersReducedMotion()) {
        return
      }
      const { node, box } = ring
      const c = card.getBoundingClientRect()
      const scale = (c.width * 0.5) / box.width
      node.setAttribute('aria-hidden', 'true')
      root.append(node)
      gsap.set(node, {
        position: 'fixed',
        left: box.x,
        top: box.y,
        width: box.width,
        margin: 0,
        pointerEvents: 'none',
        transformOrigin: '0 0',
      })
      gsap
        .timeline({ onComplete: () => node.remove() })
        .to(node, {
          x: c.x + (c.width - box.width * scale) / 2 - box.x,
          y: c.y + c.height * 0.45 - (box.width * scale) / 2 - box.y,
          scale,
          duration: 0.9,
          ease: 'power3.inOut',
        })
        .to(node, { autoAlpha: 0, duration: 0.3 }, 0.65)
        .from(
          card,
          { autoAlpha: 0, scale: 0.92, duration: 0.6, ease: EASE_OUT },
          0.62,
        )
    },
    { dependencies: [root] },
  )

  return (
    <Dialog open onOpenChange={onLeave}>
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 block h-dvh max-w-none translate-none overflow-hidden rounded-none! border-0 bg-transparent! p-0 shadow-none data-[state=open]:animate-none! sm:max-w-none"
      >
        <div
          ref={setRoot}
          className="theme-dark absolute inset-0 flex flex-col items-center gap-5 overflow-y-auto bg-background px-4 py-8 text-foreground"
        >
          <header className="mt-auto flex flex-col items-center gap-1 text-center">
            <DialogTitle className="text-2xl font-medium">
              {t('wrapup.share.card')}
            </DialogTitle>
            <DialogDescription className={guided ? 'sr-only' : undefined}>
              {t('wrapup.share.hint')}
            </DialogDescription>
          </header>
          <div className="mb-auto w-full max-w-md">
            <WeekSharePanel
              weekStart={weekStart}
              leave={guided ? undefined : t('close.sky.keep')}
              onLeave={onLeave}
              onUsed={() => setUsed(true)}
            />
          </div>
          {guided ? (
            <>
              <GuideBar
                title={t('wrapup.guide.card.title')}
                text={t('wrapup.guide.card.text')}
                className="sticky bottom-0 w-full max-w-6xl shrink-0"
              >
                <div data-guide="card-leave" className="contents">
                  {used ? (
                    <Button type="button" onClick={onLeave}>
                      {t('guide.ok')}
                    </Button>
                  ) : (
                    <GuideLater label={t('close.sky.keep')} onClick={onLeave} />
                  )}
                </div>
              </GuideBar>
              <GuideDot
                reveal
                target={
                  used
                    ? '[data-guide="card-leave"] button'
                    : '[data-guide="share"] button'
                }
              />
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
