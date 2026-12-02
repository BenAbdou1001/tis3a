import type { MouseEvent } from 'react'
import { Button } from '@/shared/components/ui/button'
import { copy } from '../copy'
import { SOON_ID } from '../lib/anchors'

// Until sign-in exists (W1.1) the button is a real link to the "قريبًا" note; it also moves focus there.
// W1.1 swaps it for a `Link` to /login and deletes the note.
function goToSoonNote(event: MouseEvent<HTMLAnchorElement>) {
  const note = document.getElementById(SOON_ID)
  if (!note) {
    return
  }
  event.preventDefault()
  note.focus()
}

export function StartLink({ onLapis = false }: { onLapis?: boolean }) {
  return (
    <Button
      asChild
      size="lg"
      className={`h-11 px-8 text-base font-semibold ${
        onLapis
          ? 'bg-primary-foreground text-primary hover:bg-primary-foreground/90 focus-visible:ring-primary-foreground/60'
          : ''
      }`}
    >
      <a href={`#${SOON_ID}`} onClick={goToSoonNote}>
        {copy.cta}
      </a>
    </Button>
  )
}
