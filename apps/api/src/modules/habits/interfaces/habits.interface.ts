import type { IPrayerWeekCalendar } from '@common/prayer/interfaces/prayer.interface';
import type {
    Block,
    HabitMinutes,
    HabitStatus,
    HabitWeekState,
} from '@tis3a/contracts';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { habitChecksTable } from '@modules/habits/tables/habits.habit-checks.table';
import type { habitsTable } from '@modules/habits/tables/habits.table';

export type IHabits = Omit<InferSelectModel<typeof habitsTable>, 'minutes'> & {
    minutes: HabitMinutes;
};
export type IHabitCheck = InferSelectModel<typeof habitChecksTable>;
/** What streaks, status and history read of a check. */
export type IHabitCheckDay = Pick<
    IHabitCheck,
    'habitId' | 'localDate' | 'late'
>;

/** The columns a create sets (the owner is passed apart; the repository places it last). */
export type IHabitsCreate = Pick<
    InferInsertModel<typeof habitsTable>,
    'name' | 'swatch' | 'block'
> & { minutes: HabitMinutes; startsOn: string };
export type IHabitsChange = Partial<
    Pick<IHabits, 'name' | 'swatch' | 'block' | 'minutes'>
>;

/** A habit's window on one day, in minutes since local midnight. */
export interface IHabitWindow {
    block: Block;
    startMinute: number;
    endMinute: number;
    /** The habit's own block does not exist that day; `block` is the nearest one used instead. */
    moved: boolean;
}

/** One day of a habit's record from its first day: `streak` as of that day, `forgiven` for a rest day. */
export interface IHabitDay {
    date: string;
    check: IHabitCheckDay | undefined;
    streak: number;
    forgiven: boolean;
}

export interface IHabitStreak {
    current: number;
    best: number;
    restDayUsedThisWeek: boolean;
    consistency: number;
}

/** A user's active habits and every check of them: what a list at any instant is computed from. */
export interface IHabitsRecords {
    habits: IHabits[];
    checks: IHabitCheckDay[];
}

/** Where a list is computed: the user's day (blocks, date, zone), the local minute and the week start. */
export interface IHabitsAt {
    day: IDay;
    minute: number;
    calendar: IPrayerWeekCalendar;
}

export type IHabitsItem = IHabits & {
    window: IHabitWindow;
    status: HabitStatus;
    streak: IHabitStreak;
    week: { date: string; state: HabitWeekState }[];
    slipping: boolean;
};
