import type { MouseEvent } from 'react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { SOON_ID } from '../lib/anchors'

// Until sign-in exists (W1.1) the button is a real link to the "قريبًا" note; it also moves focus there.
// W1.1 swaps it for a `Link` to /login and deletes the note.
function goToSoonNote(event: MouseEvent<HTMLAnchorElement>) {
  const note = document.getElementById(SOON_ID)
  if (!note) {
    return
  }
  event.preventDefault()
  // The hero button sits about 2000 px above the note: glide there instead of jumping (reduced motion: jump).
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  note.focus({ preventScroll: true })
  note.scrollIntoView({
    behavior: reduce ? 'auto' : 'smooth',
    block: 'center',
  })
}

export function StartLink({ onLapis = false }: { onLapis?: boolean }) {
  return (
    <Button
      asChild
      size="lg"
      className={`h-11 px-8 text-base font-semibold motion-safe:active:scale-[0.97] ${
        onLapis
          ? 'bg-primary-foreground text-primary hover:bg-primary-foreground/90 focus-visible:ring-primary-foreground/60'
          : ''
      }`}
    >
      <a href={`#${SOON_ID}`} onClick={goToSoonNote}>
        {t('landing.cta')}
      </a>
    </Button>
  )
}
