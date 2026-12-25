import type { Weekday } from '@tis3a/contracts';
import type {
    IPrayerWeek,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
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

/** Weekday of a date (0 = Monday … 6 = Sunday), or `null` when it is not a real date. */
export function weekdayOf(date: string): Weekday | null {
    const day = calendarDay(date);
    return day && (((day.getDay() + 6) % 7) as Weekday);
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

/** `date` moved by whole days, or `null` when it is not a real date. */
export function shiftDate(date: string, days: number): string | null {
    const day = calendarDay(date);
    return day && shift(day, days);
}

/**
 * The user-week holding `date` (A1.8 FR-04), or `null` when `date` is not a real date. Before `weekStartNextFrom`
 * weeks start on `weekStartDow`, and the last of them ends the day before it (the short week); from it they start on
 * `weekStartDowNext`.
 */
export function weekOf(
    date: string,
    calendar: IPrayerWeekCalendar,
): IPrayerWeek | null {
    const { weekStartDowNext: nextDow, weekStartNextFrom: nextFrom } = calendar;
    const switched = nextDow !== null && nextFrom !== null && date >= nextFrom;
    const start = weekStartOf(
        date,
        (switched ? nextDow : calendar.weekStartDow) as Weekday,
    );
    const end = start && shiftDate(start, WeekLength - 1);
    if (!start || !end) {
        return null;
    }
    if (!switched && nextFrom !== null && end >= nextFrom) {
        return { start, end: shiftDate(nextFrom, -1) ?? end };
    }

    return { start, end };
}

/** The dates of a week, `start` to `end`. */
export function weekDays({ start, end }: IPrayerWeek): string[] {
    const days: string[] = [];
    for (let date: string | null = start; date && date <= end;) {
        days.push(date);
        date = shiftDate(date, 1);
    }

    return days;
}

/** The week a plan stored for `weekStart` covers: 7 days when weeks no longer start on that day (an older alignment). */
export function weekStarting(
    weekStart: string,
    calendar: IPrayerWeekCalendar,
): IPrayerWeek {
    const week = weekOf(weekStart, calendar);
    return week?.start === weekStart
        ? week
        : {
              start: weekStart,
              end: shiftDate(weekStart, WeekLength - 1) ?? weekStart,
          };
}

/** The week alignment out of a settings row (only the three columns, so a cached copy holds nothing else). */
export function calendarOf({
    weekStartDow,
    weekStartDowNext,
    weekStartNextFrom,
}: IPrayerWeekCalendar): IPrayerWeekCalendar {
    return { weekStartDow, weekStartDowNext, weekStartNextFrom };
}
