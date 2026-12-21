import type { InsightsAreaDto } from '@tis3a/contracts';
import type { IPrayerWeekCalendar } from '@common/prayer/interfaces/prayer.interface';
import type { IAreas } from '@modules/areas/interfaces/areas.interface';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsRecords } from '@modules/habits/interfaces/habits.interface';
import type { ISessions } from '@modules/sessions/interfaces/sessions.interface';

/** What the figures read of a session. */
export type IInsightsSession = Pick<
    ISessions,
    'areaId' | 'localDate' | 'minutes'
> & { startMinute: number };

/** An area's figures before its name and swatch are joined. */
export type IInsightsAreaFigures = Omit<InsightsAreaDto, 'name' | 'swatch'>;

/** Everything a period's insights are computed from; the domain applies the rules that need data or settings. */
export interface IInsightsSource {
    from: string;
    to: string;
    /** The user's local today. */
    today: string;
    timezone: string;
    calendar: IPrayerWeekCalendar;
    /** Sessions from `from` to today (or `to`), oldest first. */
    sessions: IInsightsSession[];
    /** The previous period's sessions; `null` when the two periods are not comparable. */
    previousSessions: IInsightsSession[] | null;
    /** The day of each date holding a session. */
    days: IDay[];
    /** Elapsed dates of the period with a plan. */
    planDates: string[];
    /** Planned minutes per area over `planDates`, areas in first-seen plan order. */
    plannedMinutes: { areaId: string; minutes: number }[];
    habits: IHabitsRecords;
    /** Every area of the user, archived ones included, for names and swatches. */
    areas: Pick<IAreas, 'id' | 'name' | 'swatch'>[];
}
