import type { InsightsAreaDto, InsightsGoalDto } from '@tis3a/contracts';
import type { IPrayerWeekCalendar } from '@common/prayer/interfaces/prayer.interface';
import type { IAreas } from '@modules/areas/interfaces/areas.interface';
import type { ICloses } from '@modules/closes/interfaces/closes.interface';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsRecords } from '@modules/habits/interfaces/habits.interface';
import type { ISessions } from '@modules/sessions/interfaces/sessions.interface';
import type { ITasks } from '@modules/tasks/interfaces/tasks.interface';

/** What the figures read of a session. */
export type IInsightsSession = Pick<
    ISessions,
    'areaId' | 'taskId' | 'localDate' | 'minutes'
> & { startMinute: number };

/** An area's plan against its log. */
export type IInsightsAreaFigures = Pick<
    InsightsAreaDto,
    'areaId' | 'plannedMinutes' | 'loggedMinutes'
>;

/** A reviewed week; `taskIds` are read for the first goal only. */
export type IInsightsGoal = Omit<InsightsGoalDto, 'tasks'> & {
    taskIds: string[];
};

/** Everything a period's insights are computed from; the domain applies the rules that need data or settings. */
export interface IInsightsSource {
    from: string;
    to: string;
    /** The user's local today. */
    today: string;
    /** The week of the user's first plan; `null` without one. */
    firstWeekStart: string | null;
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
    /** Every task of the user, for titles and what was finished when. */
    tasks: Pick<ITasks, 'id' | 'title' | 'doneAt'>[];
    /** The Daily Close notes of the period. */
    notes: Pick<ICloses, 'localDate' | 'note'>[];
    /** The latest achieved goal, then other reviewed weeks; empty without an achieved one. */
    goals: IInsightsGoal[];
}
