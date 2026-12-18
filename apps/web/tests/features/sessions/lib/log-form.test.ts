import { describe, expect, it } from 'vitest'
import {
  firstFree,
  logDefaults,
  logPlacement,
  logProblem,
  pickTask,
} from '@/features/sessions/lib/log-form'
import type { LogDay } from '@/features/sessions/types'

const at = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}
const span = (from: string, to: string) => ({ start: at(from), end: at(to) })

describe('firstFree', () => {
  it('skips the sessions covering the start, one after the other', () => {
    expect(
      firstFree([span('13:30', '14:00'), span('13:00', '13:30')], at('13:10')),
    ).toBe(at('14:00'))
  })

  it('keeps a start no session covers', () => {
    expect(firstFree([span('13:00', '13:30')], at('12:00'))).toBe(at('12:00'))
  })
})

describe('logDefaults', () => {
  const block = span('13:00', '16:00')

  it('starts at the block first free minute with the longest preset up to 1 h 30', () => {
    expect(logDefaults(block, [span('13:00', '13:20')], at('18:00'))).toEqual({
      ...span('13:20', '14:50'),
      preset: 90,
    })
  })

  it('takes a shorter preset that still ends before now', () => {
    expect(logDefaults(block, [], at('14:10'))).toEqual({
      ...span('13:00', '14:00'),
      preset: 60,
    })
  })

  it('stops before the next session', () => {
    expect(logDefaults(block, [span('13:40', '14:00')], at('18:00'))).toEqual({
      ...span('13:00', '13:30'),
      preset: 30,
    })
  })

  it('falls back to custom times when no preset fits', () => {
    expect(logDefaults(block, [], at('13:20'))).toEqual({
      ...span('13:00', '13:20'),
      preset: null,
    })
  })
})

describe('logProblem', () => {
  const now = at('14:20')

  it('says a start or an end that is not a time', () => {
    expect(logProblem(null, at('14:00'), [], now)?.message).toBe(
      'البداية ليست وقتًا. اكتبها هكذا 14:05.',
    )
    expect(logProblem(at('13:00'), null, [], now)?.message).toBe(
      'النهاية ليست وقتًا. اكتبها هكذا 15:30.',
    )
  })

  it('fixes an end before the start with an hour after it, up to now', () => {
    expect(logProblem(at('14:00'), at('13:00'), [], now)).toEqual({
      message: 'النهاية قبل البداية.',
      fix: { label: 'اجعل النهاية 14:20', ...span('14:00', '14:20') },
    })
  })

  it('fixes an end in the future with now', () => {
    expect(logProblem(at('13:00'), at('15:00'), [], now)).toEqual({
      message: 'تنتهي بعد الآن (14:20). سجّل عملًا انتهى.',
      fix: { label: 'حتى الآن', ...span('13:00', '14:20') },
    })
  })

  it('fixes an overlap by starting after the other session, same length', () => {
    expect(
      logProblem(at('13:10'), at('13:40'), [span('13:00', '13:30')], now),
    ).toEqual({
      message: 'تتداخل مع جلستك \u206613:00–13:30\u2069.',
      fix: { label: 'ابدأ بعد 13:30', ...span('13:30', '14:00') },
    })
  })

  it('moves past back-to-back sessions in one fix', () => {
    expect(
      logProblem(
        at('13:10'),
        at('13:40'),
        [span('13:00', '13:30'), span('13:30', '13:50')],
        now,
      )?.fix,
    ).toEqual({ label: 'ابدأ بعد 13:50', ...span('13:50', '14:20') })
  })

  it('offers no overlap fix that would end after now', () => {
    expect(
      logProblem(at('13:10'), at('14:10'), [span('13:00', '13:30')], now)?.fix,
    ).toBeUndefined()
  })

  it('finds nothing wrong with free times that ended', () => {
    expect(
      logProblem(at('13:30'), at('14:00'), [span('13:00', '13:30')], now),
    ).toBeNull()
  })
})

describe('logPlacement', () => {
  const day: LogDay = {
    blocks: [
      { name: 'after_dhuhr', ...span('12:50', '14:40') },
      { name: 'after_asr', ...span('15:10', '17:00') },
    ],
    prayers: [{ name: 'asr', minute: at('14:40') }],
  }

  it('names the block holding the start', () => {
    expect(logPlacement(day, span('13:00', '14:00'))).toBe(
      'تُحسب في بعد الظهر (\u206612:50–14:40\u2069)',
    )
  })

  it('files a start in a prayer gap under the block before it', () => {
    expect(logPlacement(day, span('14:50', '15:00'))).toBe(
      'تُحسب في بعد الظهر (\u206612:50–14:40\u2069) · تتجاوز نهايتها',
    )
  })

  it('says when it runs past the block and crosses an adhan', () => {
    expect(logPlacement(day, span('14:00', '15:00'))).toBe(
      'تُحسب في بعد الظهر (\u206612:50–14:40\u2069) · تتجاوز نهايتها · تعبر العصر 14:40',
    )
  })

  it('is empty before the first block', () => {
    expect(logPlacement(day, span('05:00', '06:00'))).toBe('')
  })
})

describe('pickTask', () => {
  const task = (id: string, thisWeek: boolean, isGoal: boolean) => ({
    id,
    title: id,
    areaId: 'a',
    thisWeek,
    isGoal,
  })

  it('takes a goal task first, then the oldest planned one, never one outside this week', () => {
    expect(
      pickTask([task('old', true, false), task('goal', true, true)], 'a'),
    ).toBe('goal')
    expect(
      pickTask([task('old', true, false), task('new', true, false)], 'a'),
    ).toBe('old')
    expect(pickTask([task('later', false, true)], 'a')).toBe('')
    expect(pickTask([task('old', true, false)], 'b')).toBe('')
  })
})
