import { describe, expect, it } from 'vitest'
import { planFormSchema } from '@/features/plans/lib/schema'

const values = (
  points: Record<string, number>,
  goalText = 'إنهاء الفصل الأول',
) => ({
  goalText,
  goalTaskIds: [],
  newGoalTasks: [],
  points,
  drafts: [],
  scheduleMode: 'arrange' as const,
})

describe('planFormSchema', () => {
  it('accepts exactly 9 points and a 10-character goal', () => {
    expect(
      planFormSchema.safeParse(values({ a: 4, b: 5 }, '1234567890')).success,
    ).toBe(true)
  })

  it.each([
    ['8 points', values({ a: 4, b: 4 })],
    ['10 points', values({ a: 5, b: 5 })],
    ['a 9-character goal', values({ a: 9 }, '123456789')],
    [
      'an unnamed draft',
      {
        ...values({ a: 9 }),
        drafts: [{ key: 'd', name: ' ', swatch: 'ochre' as const }],
      },
    ],
  ])('refuses %s', (_name, input) => {
    expect(planFormSchema.safeParse(input).success).toBe(false)
  })
})
