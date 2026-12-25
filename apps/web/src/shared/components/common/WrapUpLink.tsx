import { Link, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/shared/components/ui/button'
import { gsap, prefersReducedMotion, useGSAP } from '@/shared/lib/motion'

interface WrapUpLinkProps {
  className?: string
  children: ReactNode
}

/** The way into the wrap-up: the dark of its film grows out of the button, and the page opens behind it. */
export function WrapUpLink({ className, children }: WrapUpLinkProps) {
  const router = useRouter()
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null)
  const curtain = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (!from) {
        return
      }
      const at = `at ${from.x}px ${from.y}px`
      gsap.fromTo(
        curtain.current,
        { clipPath: `circle(0% ${at})` },
        {
          clipPath: `circle(150% ${at})`,
          duration: 0.85,
          ease: 'power2.inOut',
          onComplete: () => void router.navigate({ to: '/wrapup' }),
        },
      )
    },
    { dependencies: [from] },
  )

  return (
    <>
      <Button asChild className={className}>
        <Link
          to="/wrapup"
          data-guide="wrapup"
          onClick={(event) => {
            // Another tab, or less motion: a plain link.
            if (
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              prefersReducedMotion()
            ) {
              return
            }
            event.preventDefault()
            void router.preloadRoute({ to: '/wrapup' })
            const box = event.currentTarget.getBoundingClientRect()
            setFrom({ x: box.x + box.width / 2, y: box.y + box.height / 2 })
          }}
        >
          {children}
        </Link>
      </Button>
      {from
        ? createPortal(
            <div
              ref={curtain}
              className="theme-dark fixed inset-0 z-50 bg-background"
            />,
            document.body,
          )
        : null}
    </>
  )
}
