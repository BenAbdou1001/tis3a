import { Injectable } from '@nestjs/common';
import type { HighLatRule } from '@tis3a/contracts';
import { PrayerDateInvalidException } from '@common/prayer/exceptions/prayer.date-invalid.exception';
import { PrayerCalculationFailedException } from '@common/prayer/exceptions/prayer.calculation-failed.exception';
import { PrayerLocationMissingException } from '@common/prayer/exceptions/prayer.location-missing.exception';
import type {
    IPrayerTimes,
    IPrayerTimesInput,
    IPrayerWeek,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import {
    calculateInstants,
    calculationParameters,
    calendarDay,
    isValidCoordinates,
    isValidSettings,
    isValidTimezone,
    usableMinutes,
} from '@common/prayer/utils/prayer.calculation.util';
import {
    isFullWeek,
    shiftDate,
    weekOf,
} from '@common/prayer/utils/prayer.week.util';

const FALLBACK_RULE: HighLatRule = 'seventh_of_the_night';

/** Offline, deterministic prayer times (decision D-04). The only place that calls `adhan`. */
@Injectable()
export class PrayerService {
    /** The user-week holding `date` (A1.8 FR-04: 7 days, or fewer for the short week before a week-start change). */
    weekOf(date: string, calendar: IPrayerWeekCalendar): IPrayerWeek {
        const week = weekOf(date, calendar);
        if (!week) {
            throw new PrayerDateInvalidException();
        }
        return week;
    }

    /** The week after `week`, or before it with `step` -1. */
    adjacentWeek(
        week: IPrayerWeek,
        calendar: IPrayerWeekCalendar,
        step: 1 | -1,
    ): IPrayerWeek {
        const date = shiftDate(step === 1 ? week.end : week.start, step);
        if (!date) {
            throw new PrayerDateInvalidException();
        }
        return this.weekOf(date, calendar);
    }

    /** The next (or, with `step` -1, previous) week that can be planned: the short week is skipped. */
    adjacentPlannableWeek(
        week: IPrayerWeek,
        calendar: IPrayerWeekCalendar,
        step: 1 | -1,
    ): IPrayerWeek {
        const adjacent = this.adjacentWeek(week, calendar, step);
        return isFullWeek(adjacent)
            ? adjacent
            : this.adjacentWeek(adjacent, calendar, step);
    }

    /**
     * The five prayers of a local date, as UTC instants and local minutes of the day.
     * Applies the user's high-latitude rule; when it gives no usable day, falls back to `seventh_of_the_night`.
     */
    times(input: IPrayerTimesInput): IPrayerTimes {
        const { lat, lng, date, timezone } = input;
        if (lat == null || lng == null) {
            throw new PrayerLocationMissingException();
        }
        const day = calendarDay(date);
        if (
            !day ||
            !isValidCoordinates(lat, lng) ||
            !isValidTimezone(timezone) ||
            !isValidSettings(input.method, input.madhab, input.highLatRule)
        ) {
            throw new PrayerCalculationFailedException();
        }

        const attempt = (rule: HighLatRule) => {
            const params = calculationParameters(
                input.method,
                input.madhab,
                rule,
            );
            const instants = calculateInstants(lat, lng, day, params);
            const minutes = usableMinutes(instants, timezone);
            return minutes && { instants, minutes };
        };

        const primary = attempt(input.highLatRule);
        if (primary) {
            return { ...primary, adjusted: false };
        }
        const fallback =
            input.highLatRule === FALLBACK_RULE ? null : attempt(FALLBACK_RULE);
        if (fallback) {
            return { ...fallback, adjusted: true };
        }
        throw new PrayerCalculationFailedException();
    }
}
