import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type { ShareFormat } from '@tis3a/contracts';
import type {
    ICloses,
    IClosesCreate,
    IClosesShareImageRow,
    IClosesShareSubject,
} from '@modules/closes/interfaces/closes.interface';

/** Reads see only closes that are not undone. */
export interface IClosesRepository {
    findOneById(userId: string, id: string): Promise<ICloses | null>;
    findOneByDate(userId: string, localDate: string): Promise<ICloses | null>;
    /** The closes from `from` to `to`, both local dates included. */
    findNotes(
        userId: string,
        from: string,
        to: string,
    ): Promise<Pick<ICloses, 'localDate' | 'note'>[]>;
    /** `null` when the day already has a close. */
    create(userId: string, values: IClosesCreate): Promise<ICloses | null>;
    undo(userId: string, id: string, at: Date): Promise<void>;
    /** The newest image of the close or week in that format that is not failed, created after `since`. */
    findLatestImage(
        userId: string,
        subject: IClosesShareSubject,
        format: ShareFormat,
        since: Date,
    ): Promise<IClosesShareImageRow | null>;
    findImage(userId: string, id: string): Promise<IClosesShareImageRow | null>;
    /** `createdAt` comes from the app clock, which the backoff and the purge read too. */
    createImage(
        userId: string,
        subject: IClosesShareSubject,
        format: ShareFormat,
        createdAt: Date,
    ): Promise<IClosesShareImageRow>;
    /** Pending images of every user, oldest first: the worker's queue. */
    findDueImages(limit: number): Promise<IClosesShareImageRow[]>;
    /** Counts an attempt when the image is still pending with `attempts` tries; `null` when another worker took it. */
    claimImage(
        id: string,
        attempts: number,
    ): Promise<IClosesShareImageRow | null>;
    completeImage(id: string, attempts: number, png: Buffer): Promise<void>;
    /** Records the error; `failed` ends the retries. */
    failImage(
        id: string,
        attempts: number,
        error: string,
        failed: boolean,
    ): Promise<void>;
    /** The PNG of a rendered image, read by its signed link (the link is the proof of ownership). */
    findImagePng(id: string): Promise<Buffer | null>;
    /** Deletes images created before `before`; returns how many. */
    purgeExpiredImages(before: Date): Promise<number>;
    /** Deletes all of the user's daily closes and share images. */
    deleteAll(userId: string, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
