import { useState } from 'react'
import { cn } from '@/shared/lib/utils'

interface UserAvatarProps {
  name: string
  /** The uploaded picture or the one from Google, `null` without one. */
  src: string | null
  className?: string
}

// One grapheme, so a letter with its marks (or an emoji) stays whole.
const firstLetter = (name: string) =>
  new Intl.Segmenter().segment(name.trim())[Symbol.iterator]().next().value
    ?.segment ?? ''

/** The user's picture in a circle; the first letter of the name when there is none or it fails to load. */
export function UserAvatar({ name, src, className }: UserAvatarProps) {
  const [failed, setFailed] = useState<string | null>(null)
  const showImage = src !== null && failed !== src
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-sm font-semibold text-secondary-foreground',
        className,
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full object-cover"
          onError={() => setFailed(src)}
        />
      ) : (
        firstLetter(name)
      )}
    </span>
  )
}
