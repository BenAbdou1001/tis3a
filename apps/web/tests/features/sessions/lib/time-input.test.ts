import { describe, expect, it } from 'vitest'
import { parseClockInput } from '@/features/sessions/lib/time-input'

describe('parseClockInput', () => {
  it.each([
    ['14:05', 845],
    ['14.05', 845],
    ['1405', 845],
    ['9:5', 545],
    [' 905 ', 545],
  ])('accepts %s', (text, minute) => {
    expect(parseClockInput(text)).toBe(minute)
  })

  it.each(['25:00', '14:60', '', 'abc', '12345'])('rejects %s', (text) => {
    expect(parseClockInput(text)).toBeNull()
  })
})
