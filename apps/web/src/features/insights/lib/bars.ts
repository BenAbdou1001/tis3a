import type { InsightsDto } from '@tis3a/contracts'
import {
  dayMonth,
  dayNumber,
  monthName,
  weekdayLetter,
  weekdayName,
} from '@/shared/lib/date'

/** Weeks have room for their dates up to here; beyond it only the months are named. */
const FEW = 6

/** The text under each bar, empty where there is no room: "25 نوفمبر", "30", "7 ديسمبر", "14". */
export function barLabels(
  starts: string[],
  unit: InsightsDto['areaBarUnit'],
): string[] {
  const isNewMonth = (index: number) =>
    starts[index]?.slice(0, 7) !== starts[index - 1]?.slice(0, 7)
  if (unit === 'month') {
    return starts.map((start, index) =>
      starts.length <= FEW || index % 3 === 0 ? monthName(start) : '',
    )
  }
  if (unit === 'day') {
    return starts.map((start) =>
      starts.length < FEW
        ? weekdayName(start)
        : starts.length <= 7
          ? weekdayLetter(start)
          : String(dayNumber(start)),
    )
  }
  return starts.map((start, index) =>
    isNewMonth(index)
      ? starts.length <= FEW
        ? dayMonth(start)
        : monthName(start)
      : starts.length <= FEW
        ? String(dayNumber(start))
        : '',
  )
}
