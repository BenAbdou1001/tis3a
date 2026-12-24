import { queryOptions, useQuery } from '@tanstack/react-query'
import { writtenOn } from '../lib/written'
import type { Note } from '../types'
import { notesKeys } from './keys'
import { toNote } from './mappers'
import { notesService } from './service'

/** The open notes of every area, newest first. */
export const notesListOptions = () =>
  queryOptions({
    queryKey: notesKeys.lists(),
    queryFn: () => notesService.list(),
    select: (dtos) => dtos.map(toNote),
  })

export const useNotesList = () => useQuery(notesListOptions())

const ME_STALE_MS = 5 * 60_000

/** The day a note was written: the server and the browser both read it at the user's place. */
export const useWrittenOn = (note: Note) =>
  useQuery({
    queryKey: notesKeys.me,
    queryFn: () => notesService.me(),
    select: (me) => writtenOn(note, me.settings.timezone),
    staleTime: ME_STALE_MS,
  }).data ?? writtenOn(note, null)
