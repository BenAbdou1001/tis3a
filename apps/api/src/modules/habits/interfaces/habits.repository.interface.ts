import type {
    IHabitCheck,
    IHabits,
    IHabitsChange,
    IHabitsCreate,
} from '@modules/habits/interfaces/habits.interface';

export interface IHabitsRepository {
    /** Active (not archived) habits, by position. */
    findActive(userId: string): Promise<IHabits[]>;
    findOneActive(userId: string, id: string): Promise<IHabits | null>;
    /** Placed last among the user's active habits. */
    create(userId: string, values: IHabitsCreate): Promise<IHabits>;
    /** `null` when the habit is not an active one of the user. */
    update(
        userId: string,
        id: string,
        changes: IHabitsChange,
    ): Promise<IHabits | null>;
    /** `false` when the habit is not an active one of the user. Checks are kept. */
    archive(userId: string, id: string): Promise<boolean>;
    /** The user's checks of one local date. */
    findChecks(userId: string, localDate: string): Promise<IHabitCheck[]>;
    /** `null` when the habit already has a check that date, or is no longer an active one of the user. */
    createCheck(
        userId: string,
        check: Pick<
            IHabitCheck,
            'habitId' | 'localDate' | 'checkedAt' | 'late'
        >,
    ): Promise<IHabitCheck | null>;
    /** `false` when there was no check that date. */
    deleteCheck(
        userId: string,
        habitId: string,
        localDate: string,
    ): Promise<boolean>;
}
