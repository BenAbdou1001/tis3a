import { expect, it } from 'vitest'
import { writtenOn } from '@/features/notes/lib/written'

it("dates a note at the user's place, wherever it is read", () => {
  const note = {
    id: 'n1',
    text: 'اتصل بالمكتبة',
    areaId: null,
    createdAt: Date.parse('2026-12-24T23:30:00.000Z'),
  }
  expect(writtenOn(note, 'Africa/Algiers')).toBe('2026-12-25')
  expect(writtenOn(note, 'America/New_York')).toBe('2026-12-24')
})
