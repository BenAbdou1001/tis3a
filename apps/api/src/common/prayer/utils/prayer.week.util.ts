import type { Weekday } from '@tis3a/contracts';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';

const WeekLength = 7;

/** `day` moved by whole days as `YYYY-MM-DD`; UTC arithmetic, so no daylight-saving shift. */
function shift(day: Date, days: number): string {
    return new Date(
        Date.UTC(day.getFullYear(), day.getMonth(), day.getDate() + days),
    )
        .toISOString()
        .slice(0, 10);
}

/** First day of the week holding `date` (`weekStartDow`: 0 = Monday … 6 = Sunday), or `null` when `date` is not a real date. */
export function weekStartOf(
    date: string,
    weekStartDow: Weekday,
): string | null {
    const day = calendarDay(date);
    if (!day) {
        return null;
    }
    const daysBack = (((day.getDay() + 6) % 7) - weekStartDow + 7) % 7;
    return shift(day, -daysBack);
}

/** The seven dates from `weekStart`, or `null` when it is not a real date. */
export function weekDates(weekStart: string): string[] | null {
    const day = calendarDay(weekStart);
    return day && Array.from({ length: WeekLength }, (_, i) => shift(day, i));
}
