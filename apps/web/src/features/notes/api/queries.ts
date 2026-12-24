import { queryOptions, useQuery } from '@tanstack/react-query'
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
