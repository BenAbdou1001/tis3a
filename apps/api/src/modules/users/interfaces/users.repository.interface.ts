import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IUsers,
    IUsersCreate,
    IUsersProfileUpdate,
    IUsersSettings,
    IUsersSettingsUpdate,
    IUsersWithSettings,
} from '@modules/users/interfaces/users.interface';

export interface IUsersRepository {
    findOneById(
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null>;
    findOneByEmail(
        email: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null>;
    findOneByGoogleSub(
        googleSub: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null>;
    /** Inserts the user and its default settings; null when the email or Google subject is already taken. */
    create(
        values: IUsersCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null>;
    linkGoogle(
        userId: string,
        googleSub: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null>;
    /** null removes the password (the account becomes Google-only). */
    setPassword(
        userId: string,
        passwordHash: string | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null>;
    markEmailVerified(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null>;
    updateProfile(
        userId: string,
        values: IUsersProfileUpdate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null>;
    updateSettings(
        userId: string,
        values: IUsersSettingsUpdate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersSettings | null>;
    markOnboarded(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null>;
}
