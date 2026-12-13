import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import type {
    IAuthRefreshToken,
    IAuthRefreshTokenCreate,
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
}
