import { describe, expect, it } from 'vitest'
import { leadLabel, toDueReminder } from '@/features/reminders/api/mappers'

describe('toDueReminder', () => {
  const dto = {
    prayer: 'asr',
    at: '2026-12-17T13:22:00.000Z',
    minutesTo: 15,
  } as const

  it('names the prayer and reads its time at the user’s place', () => {
    expect(toDueReminder(dto, 'Africa/Algiers')).toEqual({
      key: 'asr@2026-12-17T13:22:00.000Z',
      prayer: 'العصر',
      minutesTo: 15,
      time: '14:22',
      endsAt: Date.parse('2026-12-17T13:22:00.000Z'),
    })
  })

  it('gives another day of the same prayer another key', () => {
    const next = toDueReminder(
      { ...dto, at: '2026-12-18T13:23:00.000Z' },
      'Africa/Algiers',
    )
    expect(next.key).not.toBe(toDueReminder(dto, 'Africa/Algiers').key)
  })
})

describe('leadLabel', () => {
  it('reads 0 as at the adhan and the rest in minutes', () => {
    expect(leadLabel(0)).toBe('عند الأذان')
    expect(leadLabel(15)).toBe('15 د')
  })
})
