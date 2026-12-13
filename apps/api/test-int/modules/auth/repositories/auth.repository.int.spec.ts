import type { DatabaseService } from '@common/database/services/database.service';
import { AuthRepository } from '@modules/auth/repositories/auth.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('AuthRepository (PostgreSQL)', () => {
    const now = new Date('2026-12-02T10:00:00Z');
    const later = new Date('2026-12-03T10:00:00Z');
    const as = (database: ITestDatabaseService): DatabaseService =>
        database as DatabaseService;
    const makeUser = async (
        database: ITestDatabaseService,
        email: string,
    ): Promise<string> => {
        const created = await new UsersRepository(as(database)).create({
            email,
            displayName: 'A',
            passwordHash: 'h',
        });

        return created?.user.id as string;
    };
    const token = (userId: string, tokenHash: string, familyId: string) => ({
        userId,
        familyId,
        tokenHash,
        clientKind: 'web' as const,
        userAgent: null,
        expiresAt: later,
    });
    const familyA = '11111111-1111-4111-8111-111111111111';

    it('revokes an active token once: the second revoke finds nothing', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AuthRepository(as(database));
            const userId = await makeUser(database, 'a@example.com');
            await repository.insertRefreshToken(token(userId, 'h1', familyA));

            const first = await repository.revokeActiveRefreshToken('h1', now);
            const second = await repository.revokeActiveRefreshToken('h1', now);

            expect(first).toMatchObject({ userId, familyId: familyA });
            expect(second).toBeNull();
            expect(
                (await repository.findOneRefreshTokenByHash('h1'))?.revokedAt,
            ).toEqual(now);
        });
    });

    it('does not revoke an expired or unknown token', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AuthRepository(as(database));
            const userId = await makeUser(database, 'a@example.com');
            await repository.insertRefreshToken(token(userId, 'h1', familyA));

            expect(
                await repository.revokeActiveRefreshToken('h1', later),
            ).toBeNull();
            expect(
                await repository.revokeActiveRefreshToken('nope', now),
            ).toBeNull();
        });
    });

    it('revokes the active tokens of a family for its owner only', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AuthRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            await repository.insertRefreshToken(token(owner, 'h1', familyA));
            await repository.insertRefreshToken(token(owner, 'h2', familyA));

            expect(await repository.revokeFamily(other, familyA, now)).toBe(0);
            expect(await repository.revokeFamily(owner, familyA, now)).toBe(2);
            expect(await repository.revokeFamily(owner, familyA, now)).toBe(0);
        });
    });

    it('refuses an unknown client kind and a duplicate hash', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AuthRepository(as(database));
            const userId = await makeUser(database, 'a@example.com');
            await repository.insertRefreshToken(token(userId, 'h1', familyA));

            await expect(
                repository.insertRefreshToken(token(userId, 'h1', familyA)),
            ).rejects.toThrow();
        });
    });

    describe('auth tokens', () => {
        const hourLater = new Date('2026-12-02T11:00:00Z');
        const open = (userId: string, tokenHash: string) => ({
            userId,
            tokenHash,
            purpose: 'password_reset' as const,
            expiresAt: hourLater,
        });

        it('uses a token once, for its own purpose, before it expires', async () => {
            await withIsolatedDatabase(async database => {
                const repository = new AuthRepository(as(database));
                const userId = await makeUser(database, 'a@example.com');
                await repository.insertAuthToken(open(userId, 't1'));

                expect(
                    await repository.consumeAuthToken(
                        't1',
                        'email_verification',
                        now,
                    ),
                ).toBeNull();
                const first = await repository.consumeAuthToken(
                    't1',
                    'password_reset',
                    now,
                );
                expect(first).toMatchObject({ userId, usedAt: now });
                expect(
                    await repository.consumeAuthToken(
                        't1',
                        'password_reset',
                        now,
                    ),
                ).toBeNull();
            });
        });

        it('refuses an expired or unknown token', async () => {
            await withIsolatedDatabase(async database => {
                const repository = new AuthRepository(as(database));
                const userId = await makeUser(database, 'a@example.com');
                await repository.insertAuthToken(open(userId, 't1'));

                expect(
                    await repository.consumeAuthToken(
                        't1',
                        'password_reset',
                        hourLater,
                    ),
                ).toBeNull();
                expect(
                    await repository.consumeAuthToken(
                        'nope',
                        'password_reset',
                        now,
                    ),
                ).toBeNull();
            });
        });

        it('voids only the open tokens of that user and purpose', async () => {
            await withIsolatedDatabase(async database => {
                const repository = new AuthRepository(as(database));
                const owner = await makeUser(database, 'a@example.com');
                const other = await makeUser(database, 'b@example.com');
                await repository.insertAuthToken(open(owner, 't1'));
                await repository.insertAuthToken(open(other, 't2'));
                await repository.insertAuthToken({
                    ...open(owner, 't3'),
                    purpose: 'email_verification',
                });

                expect(
                    await repository.voidOpenAuthTokens(
                        owner,
                        'password_reset',
                        now,
                    ),
                ).toBe(1);

                expect(
                    await repository.consumeAuthToken(
                        't1',
                        'password_reset',
                        now,
                    ),
                ).toBeNull();
                expect(
                    await repository.consumeAuthToken(
                        't2',
                        'password_reset',
                        now,
                    ),
                ).not.toBeNull();
                expect(
                    await repository.consumeAuthToken(
                        't3',
                        'email_verification',
                        now,
                    ),
                ).not.toBeNull();
            });
        });

        it('refuses a duplicate hash', async () => {
            await withIsolatedDatabase(async database => {
                const repository = new AuthRepository(as(database));
                const userId = await makeUser(database, 'a@example.com');
                await repository.insertAuthToken(open(userId, 't1'));

                await expect(
                    repository.insertAuthToken(open(userId, 't1')),
                ).rejects.toThrow();
            });
        });
    });

    it('revokes every refresh family of one user and no other', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AuthRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const familyB = '22222222-2222-4222-8222-222222222222';
            await repository.insertRefreshToken(token(owner, 'h1', familyA));
            await repository.insertRefreshToken(token(owner, 'h2', familyB));
            await repository.insertRefreshToken(token(other, 'h3', familyA));

            expect(await repository.revokeAllRefreshTokens(owner, now)).toBe(2);
            expect(await repository.revokeAllRefreshTokens(owner, now)).toBe(0);
            expect(
                (await repository.findOneRefreshTokenByHash('h3'))?.revokedAt,
            ).toBeNull();
        });
    });
});
