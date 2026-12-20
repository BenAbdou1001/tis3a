import { describe, expect, it } from 'vitest'
import { toClosePreview } from '@/features/close/api/mappers'
import { cardFigures, cardHours, ringPaths } from '@/features/close/lib/card'
import { closePreviewFixture } from '../../../mocks/fixtures/closes'

describe('cardHours', () => {
  it('prints h:mm as the server card does', () => {
    expect(cardHours(135)).toBe('2:15')
    expect(cardHours(0)).toBe('0:00')
    expect(cardHours(605)).toBe('10:05')
  })
})

describe('cardFigures', () => {
  const preview = toClosePreview(closePreviewFixture())

  it('gives the figures the server renders: hours, sessions, streak and its consistency', () => {
    expect(cardFigures(preview, null)).toEqual({
      hours: '2:15',
      sessions: 3,
      streak: { days: 12, habitName: 'القرآن', percent: 86 },
      note: null,
    })
  })

  it('keeps a note under 80 characters and drops a longer one', () => {
    expect(cardFigures(preview, 'ب'.repeat(79)).note).toBe('ب'.repeat(79))
    expect(cardFigures(preview, 'ب'.repeat(80)).note).toBeNull()
  })
})

describe('ringPaths', () => {
  it('draws an arc per session and a tick per prayer', () => {
    const paths = ringPaths([{ start: 480, minutes: 60 }], [255, 785], 100)
    expect(paths.arcs).toHaveLength(1)
    expect(paths.ticks).toHaveLength(2)
  })

  it('keeps a whole-day session one minute short, so it still draws', () => {
    const [arc] = ringPaths([{ start: 0, minutes: 1440 }], [], 100).arcs
    // From midnight (top) round through more than half the circle.
    expect(arc).toMatch(/^M50,3\.5 A46\.5 46\.5 0 1 1 /)
  })
})
