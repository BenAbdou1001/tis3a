import { localDateIn } from '@/shared/lib/date'
import type { Note } from '../types'

const here = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** The day a note was written, `YYYY-MM-DD`, where the reader is. */
export const writtenOn = (note: Note): string =>
  localDateIn(here(), new Date(note.createdAt))
