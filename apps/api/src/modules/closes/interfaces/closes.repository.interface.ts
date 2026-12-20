import type {
    ICloses,
    IClosesCreate,
} from '@modules/closes/interfaces/closes.interface';

/** Reads see only closes that are not undone. */
export interface IClosesRepository {
    findOneById(userId: string, id: string): Promise<ICloses | null>;
    findOneByDate(userId: string, localDate: string): Promise<ICloses | null>;
    /** `null` when the day already has a close. */
    create(userId: string, values: IClosesCreate): Promise<ICloses | null>;
    undo(userId: string, id: string, at: Date): Promise<void>;
}
