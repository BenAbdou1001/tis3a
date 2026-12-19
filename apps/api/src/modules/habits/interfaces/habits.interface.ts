import type { Block, HabitMinutes, HabitStatus } from '@tis3a/contracts';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { habitChecksTable } from '@modules/habits/tables/habits.habit-checks.table';
import type { habitsTable } from '@modules/habits/tables/habits.table';

export type IHabits = Omit<InferSelectModel<typeof habitsTable>, 'minutes'> & {
    minutes: HabitMinutes;
};
export type IHabitCheck = InferSelectModel<typeof habitChecksTable>;

/** The columns a create sets (the owner is passed apart; the repository places it last). */
export type IHabitsCreate = Pick<
    InferInsertModel<typeof habitsTable>,
    'name' | 'swatch' | 'block'
> & { minutes: HabitMinutes };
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

export type IHabitsToday = IHabits & {
    window: IHabitWindow;
    status: HabitStatus;
};
