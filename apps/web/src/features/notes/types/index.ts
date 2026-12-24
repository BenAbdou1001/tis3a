import type { Swatch } from '@tis3a/contracts'

/** One line not to forget, open until it is ticked off. */
export interface Note {
  id: string
  text: string
  /** `null` for a general note. */
  areaId: string | null
  /** When it was written, in ms. */
  createdAt: number
}

/** An active area a note can belong to. */
export interface NoteArea {
  id: string
  name: string
  swatch: Swatch
}
