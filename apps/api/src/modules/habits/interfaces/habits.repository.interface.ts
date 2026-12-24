import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    IHabitCheck,
    IHabitCheckDay,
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
    /** Every check of the user's active habits (or of one of them), oldest first. */
    findChecks(userId: string, habitId?: string): Promise<IHabitCheckDay[]>;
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
    /** Deletes all of the user's habits; their checks go with them. */
    deleteAll(userId: string, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
