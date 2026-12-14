import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IAuthRefreshToken,
    IAuthRefreshTokenCreate,
    IAuthToken,
    IAuthTokenCreate,
    IAuthTokenPurpose,
} from '@modules/auth/interfaces/auth.interface';

export interface IAuthRepository {
    insertRefreshToken(
        values: IAuthRefreshTokenCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthRefreshToken>;
    /** One conditional update: revokes the token only while it is active; null for unknown, expired, revoked or a lost race. */
    revokeActiveRefreshToken(
        tokenHash: string,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthRefreshToken | null>;
    findOneRefreshTokenByHash(
        tokenHash: string,
    ): Promise<IAuthRefreshToken | null>;
    /** Revokes every active token of the family; returns how many. */
    revokeFamily(userId: string, familyId: string, now: Date): Promise<number>;
    /** Revokes every active refresh token of the user, in every family; returns how many. */
    revokeAllRefreshTokens(
        userId: string,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<number>;
    insertAuthToken(
        values: IAuthTokenCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthToken>;
    /** Marks the user's unused tokens of a purpose as used, so only the newest link works; returns how many. */
    voidOpenAuthTokens(
        userId: string,
        purpose: IAuthTokenPurpose,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<number>;
    /** One conditional update: uses the token only while it is unused and unexpired; null otherwise or on a lost race. */
    consumeAuthToken(
        tokenHash: string,
        purpose: IAuthTokenPurpose,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthToken | null>;
}
