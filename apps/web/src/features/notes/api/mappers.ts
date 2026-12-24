import type { NoteDto } from '@tis3a/contracts'
import type { Note } from '../types'

export const toNote = (dto: NoteDto): Note => ({
  id: dto.id,
  text: dto.text,
  areaId: dto.areaId,
  createdAt: Date.parse(dto.createdAt),
})
