import { describe, expect, it } from 'vitest'
import {
  doneAt,
  skyArc,
  skyAt,
  skyHours,
  skyPoint,
  skyTone,
} from '@/features/close/lib/sky'
import { toClosePreview } from '@/features/close/api/mappers'
import { closePreviewFixture } from '../../../mocks/fixtures/closes'

const day = toClosePreview(closePreviewFixture())

describe('the sky of a day', () => {
  it('runs from Fajr to Isha, further for work outside them', () => {
    expect(skyHours(day)).toEqual({ from: 255, to: 1305 })
    expect(
      skyHours({
        ...day,
        sessions: [
          { areaId: 'a', start: 200, minutes: 30 },
          { areaId: 'a', start: 1300, minutes: 60 },
        ],
      }),
    ).toEqual({ from: 200, to: 1360 })
  })

  it('rises on the right in Arabic, on the left in English', () => {
    const fajr = skyAt(255, skyHours(day))
    // The numbers of the server's card (render.card.util.spec).
    expect(skyPoint(fajr, -1)).toBe('1074.1 466.5')
    expect(skyPoint(fajr, 1)).toBe('125.9 466.5')
    expect(skyArc(0, 0.5, -1)).toBe('M1080.0 540.0 A480 470 0 0 0 600.0 70.0')
    expect(skyArc(0, 0.5, 1)).toBe('M120.0 540.0 A480 470 0 0 1 600.0 70.0')
  })

  it('counts a session as the sun passes it', () => {
    const session = { start: 480, minutes: 60 }
    expect([400, 510, 900].map((m) => doneAt(session, m))).toEqual([0, 0.5, 1])
  })

  it('takes its light from the prayers', () => {
    expect(
      [255, 700, 1010, 1211, 1305].map((m) => skyTone(m, day.prayers)),
    ).toEqual(['dawn', 'day', 'asr', 'dusk', 'night'])
  })
})
