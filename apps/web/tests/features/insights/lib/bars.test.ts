import { describe, expect, it } from 'vitest'
import { barLabels } from '@/features/insights/lib/bars'

describe('barLabels', () => {
  it('names the month of a week only when it changes', () => {
    expect(
      barLabels(
        ['2026-11-25', '2026-11-30', '2026-12-07', '2026-12-14'],
        'week',
      ),
    ).toEqual(['25 نوفمبر', '30', '7 ديسمبر', '14'])
  })

  it('keeps the months only once the weeks are many', () => {
    const weeks = Array.from({ length: 9 }, (_, index) =>
      new Date(Date.UTC(2026, 9, 5 + index * 7)).toISOString().slice(0, 10),
    )
    expect(barLabels(weeks, 'week').filter(Boolean)).toEqual([
      'أكتوبر',
      'نوفمبر',
    ])
  })

  it('names every third month of a year', () => {
    const months = Array.from(
      { length: 12 },
      (_, index) => `2026-${String(index + 1).padStart(2, '0')}-01`,
    )
    expect(barLabels(months, 'month').filter(Boolean)).toEqual([
      'يناير',
      'أبريل',
      'يوليو',
      'أكتوبر',
    ])
  })

  it('gives days their names, letters or numbers by the room there is', () => {
    const days = (length: number) =>
      Array.from({ length }, (_, index) => `2026-12-${14 + index}`)
    expect(barLabels(days(2), 'day')).toEqual(['الاثنين', 'الثلاثاء'])
    expect(barLabels(days(7), 'day')[0]).toBe('ن')
    expect(barLabels(days(10), 'day')[0]).toBe('14')
  })
})
