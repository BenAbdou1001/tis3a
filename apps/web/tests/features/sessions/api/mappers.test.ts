import { describe, expect, it } from 'vitest'
import {
  toCreateRequest,
  toLogDay,
  toLogWeek,
  toOverlapSpan,
  toSession,
  toTimer,
} from '@/features/sessions/api/mappers'
import { ApiError } from '@/shared/types'
import { WORK_ID } from '../../../mocks/fixtures/areas'
import { meFixture } from '../../../mocks/fixtures/auth'
import { dayFixture, sessionDtoFixture } from '../../../mocks/fixtures/sessions'
import { timerFixture } from '../../../mocks/fixtures/today'

describe('toCreateRequest', () => {
  it('sends minutes and leaves out an empty task', () => {
    expect(
      toCreateRequest({
        areaId: 'a',
        taskId: '',
        date: '2026-12-18',
        start: 845,
        end: 905,
      }),
    ).toEqual({
      areaId: 'a',
      date: '2026-12-18',
      startMinute: 845,
      minutes: 60,
    })
  })
})

describe('toSession', () => {
  it('keeps minutes since midnight and adds the end', () => {
    expect(toSession(sessionDtoFixture())).toMatchObject({
      start: 780,
      end: 810,
      minutes: 30,
      areaName: 'العمل',
      taskTitle: null,
    })
  })
})

describe('toLogWeek', () => {
  it('reads today, the week start and now at the user place', () => {
    const me = meFixture()
    me.settings = {
      ...me.settings,
      timezone: 'Africa/Algiers',
      weekStartDow: 0,
    }
    // Friday 18 December 2026, 14:20 in Algiers.
    expect(toLogWeek(me, new Date('2026-12-18T13:20:00Z'))).toEqual({
      today: '2026-12-18',
      weekEnd: '2026-12-20',
      weekStart: '2026-12-14',
      now: 860,
    })
  })
})

describe('toLogDay', () => {
  it('turns block and adhan times into minutes and drops missing blocks', () => {
    const dto = dayFixture()
    dto.blocks.push({
      name: 'after_isha',
      start: '19:00',
      end: '24:00',
      durationMinutes: 0,
      type: 'rest',
      exists: false,
    })
    expect(toLogDay(dto)).toEqual({
      blocks: [
        { name: 'after_dhuhr', start: 770, end: 880 },
        { name: 'after_asr', start: 910, end: 1020 },
      ],
      prayers: [
        { name: 'dhuhr', minute: 740 },
        { name: 'asr', minute: 880 },
      ],
    })
  })
})

describe('toOverlapSpan', () => {
  it('reads the session in the way from a 422 overlap', () => {
    const error = new ApiError(422, 'overlap', {
      module: 'sessions',
      statusCodeKey: 'overlap',
      metadata: {
        session: { id: 's', date: '2026-12-18', startMinute: 840, minutes: 60 },
      },
    })
    expect(toOverlapSpan(error)).toEqual({
      date: '2026-12-18',
      start: 840,
      end: 900,
    })
  })

  it('is null for any other error', () => {
    expect(toOverlapSpan(new Error('x'))).toBeNull()
    expect(
      toOverlapSpan(
        new ApiError(422, 'inFuture', {
          module: 'sessions',
          statusCodeKey: 'inFuture',
        }),
      ),
    ).toBeNull()
  })
})

describe('toTimer', () => {
  it('maps the timer to instants', () => {
    expect(
      toTimer(
        timerFixture({
          targetMinutes: 60,
          pausedAt: '2026-06-18T13:10:00.000Z',
          pausedSeconds: 30,
          serverNow: '2026-06-18T13:20:00.000Z',
        }),
      ),
    ).toEqual({
      areaId: WORK_ID,
      startedAt: Date.parse('2026-06-18T13:00:00.000Z'),
      targetMinutes: 60,
      pausedAt: Date.parse('2026-06-18T13:10:00.000Z'),
      pausedSeconds: 30,
      serverNow: Date.parse('2026-06-18T13:20:00.000Z'),
    })
  })
})
