import { localDateIn } from '@/shared/lib/date'
import type { Note } from '../types'

const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** The day a note was written, `YYYY-MM-DD`, at the user's place (the reader's while none is saved). */
export const writtenOn = (
  note: Note,
  timezone: string | null | undefined,
): string => localDateIn(timezone ?? here(), new Date(note.createdAt))
