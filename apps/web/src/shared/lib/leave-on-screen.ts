import { canAnimate } from './animate'

/** Unmounted in this very commit: its exit starts right after, unless something takes its place first. */
let closing: HTMLElement | null = null
/** The pictures of a dialog that closed, until their exit ends. */
let pictures: HTMLElement[] = []

const clearPictures = () => {
  for (const picture of pictures) {
    picture.remove()
  }
  pictures = []
}

/**
 * The `ref` of a dialog or sheet the caller mounts to open it. Unmounting leaves Radix no time for its exit, so a picture
 * of it plays the exit instead. One that opens in its place (the form after its skeleton) takes over without an entrance.
 */
export function leaveOnScreen(content: HTMLElement | null) {
  if (!content) {
    return
  }
  const overlay = content.previousElementSibling
  const parts =
    overlay instanceof HTMLElement && overlay.dataset.slot
      ? [overlay, content]
      : [content]
  // StrictMode takes the same element away and puts it back: that one keeps its entrance.
  if ((closing && closing !== content) || pictures.length > 0) {
    for (const part of parts) {
      part.style.animation = 'none'
    }
    clearPictures()
  }
  closing = null
  return () => {
    if (!canAnimate()) {
      return
    }
    closing = content
    const { scrollTop } = content
    queueMicrotask(() => {
      if (closing !== content) {
        return
      }
      closing = null
      clearPictures()
      const own = parts.map((part) => {
        const picture = part.cloneNode(true) as HTMLElement
        picture.inert = true
        picture.removeAttribute('id')
        picture.setAttribute('aria-hidden', 'true')
        picture.style.animation = ''
        picture.dataset.state = 'closed'
        return picture
      })
      pictures = own
      document.body.append(...own)
      own.at(-1)?.scrollTo(0, scrollTop)
      void Promise.allSettled(
        own
          .flatMap((picture) => picture.getAnimations())
          .map((animation) => animation.finished),
      ).then(() => {
        // Another dialog may have closed since: its pictures are not ours to clear.
        if (pictures === own) {
          clearPictures()
        }
      })
    })
  }
}
