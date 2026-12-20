import { describe, expect, it } from 'vitest'
import { toClose, toClosePreview } from '@/features/close/api/mappers'
import { WORK_ID } from '../../../mocks/fixtures/areas'
import {
  CLOSE_ID,
  closeFixture,
  closePreviewFixture,
} from '../../../mocks/fixtures/closes'

describe('toClose', () => {
  it('keeps the id, day and note, and reads the lock time in ms', () => {
    expect(toClose(closeFixture({ note: 'يوم هادئ' }))).toEqual({
      id: CLOSE_ID,
      date: '2026-06-18',
      note: 'يوم هادئ',
      locksAt: Date.parse('2026-06-19T03:15:00.000Z'),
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
