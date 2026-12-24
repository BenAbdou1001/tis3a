import { describe, expect, it } from 'vitest'
import { toNote } from '@/features/notes/api/mappers'

describe('toNote', () => {
  it('keeps the line and its area, with the date as an instant', () => {
    expect(
      toNote({
        id: 'n1',
        text: 'إرسال الفاتورة',
        areaId: null,
        createdAt: '2026-06-18T13:00:00.000Z',
        doneAt: null,
      }),
    ).toEqual({
      id: 'n1',
      text: 'إرسال الفاتورة',
      areaId: null,
      createdAt: Date.parse('2026-06-18T13:00:00.000Z'),
    })
  })
})
