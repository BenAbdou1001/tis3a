import { describe, expect, it } from 'vitest'
import { toClose, toClosePreview } from '@/features/close/api/mappers'
import { WORK_ID } from '../../../mocks/fixtures/areas'
import {
  CLOSE_ID,
  closeFixture,
  closePreviewFixture,
} from '../../../mocks/fixtures/closes'

describe('toClose', () => {
  it('keeps the id, day and note', () => {
    expect(toClose(closeFixture({ note: 'يوم هادئ' }))).toEqual({
      id: CLOSE_ID,
      date: '2026-06-18',
      note: 'يوم هادئ',
    })
  })
})

describe('toClosePreview', () => {
  it('takes the streak consistency from the streak habit', () => {
    expect(toClosePreview(closePreviewFixture()).streak).toEqual({
      habitName: 'القرآن',
      days: 12,
      consistency: 0.857,
    })
  })

  it('gives the sky its minutes: prayers, sessions and habit windows', () => {
    const preview = toClosePreview(closePreviewFixture())
    expect(preview.prayers.map(({ minute }) => minute)).toEqual([
      255, 785, 1010, 1211, 1305,
    ])
    expect(preview.sessions[0]).toEqual({
      areaId: WORK_ID,
      start: 480,
      minutes: 60,
    })
    expect(preview.habits[0]).toMatchObject({ id: 'quran', status: 'done' })
  })

  it('gives tomorrow its start minute, area and task title', () => {
    expect(toClosePreview(closePreviewFixture()).tomorrow).toEqual({
      block: 'after_fajr',
      start: 285,
      areaId: WORK_ID,
      taskTitle: 'مراجعة العقد',
    })
  })

  it('keeps no streak, no tomorrow and no close as null', () => {
    const preview = toClosePreview(
      closePreviewFixture({ streak: null, tomorrow: null }),
    )
    expect(preview.streak).toBeNull()
    expect(preview.tomorrow).toBeNull()
    expect(preview.close).toBeNull()
  })

  it('maps the close of a closed day', () => {
    expect(
      toClosePreview(closePreviewFixture({ close: closeFixture() })).close?.id,
    ).toBe(CLOSE_ID)
  })
})
