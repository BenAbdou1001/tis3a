import type { InsightsObservationDto } from '@tis3a/contracts'
import { describe, expect, it } from 'vitest'
import { observationText } from '@/features/insights/lib/observations'

const names = {
  area: (id: string) => (id === 'a1' ? 'العمل' : '?'),
  habit: (id: string) => (id === 'h1' ? 'القراءة' : '?'),
}

const cases: [InsightsObservationDto, string][] = [
  [
    {
      key: 'periodShare',
      params: {
        period: 'fajrDhuhr',
        sharePct: 45,
        minutes: 270,
        totalMinutes: 600,
        sessions: 4,
      },
    },
    'تركيزك الأقوى بين الفجر والظهر: 45٪ من وقتك',
  ],
  [
    {
      key: 'planGap',
      params: { areaId: 'a1', plannedMinutes: 300, loggedMinutes: 420 },
    },
    'أعطيتَ العمل أكثر مما خطّطت: 7 س مقابل 5 س',
  ],
  [
    {
      key: 'planGap',
      params: { areaId: 'a1', plannedMinutes: 300, loggedMinutes: 90 },
    },
    'نال العمل أقل مما خطّطت: 1 س 30 د من 5 س',
  ],
  [
    { key: 'habitSteady', params: { habitId: 'h1', done: 6, daysOnRecord: 7 } },
    'القراءة ثابتة: 6 من 7 يومًا',
  ],
  [
    { key: 'habitWeak', params: { habitId: 'h1', missed: 4, daysOnRecord: 7 } },
    'القراءة تحتاج عناية: لم تُنجز في 4 من 7 يومًا',
  ],
  [
    { key: 'habitLate', params: { habitId: 'h1', late: 3, done: 5 } },
    'القراءة تأتي متأخرة غالبًا: 3 من 5 مرة',
  ],
  [
    {
      key: 'changeVsPrevious',
      params: { averageMinutes: 60, previousAverageMinutes: 45 },
    },
    'جلساتك أطول من الفترة السابقة: 1 س مقابل 45 د',
  ],
  [
    {
      key: 'changeVsPrevious',
      params: { averageMinutes: 30, previousAverageMinutes: 45 },
    },
    'جلساتك أقصر من الفترة السابقة: 30 د مقابل 45 د',
  ],
]

describe('observationText', () => {
  it.each(cases)('renders $key with its params', (observation, text) => {
    expect(observationText(observation, names)).toBe(text)
  })
})
