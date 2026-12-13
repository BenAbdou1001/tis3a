import type { DatabaseService } from '@common/database/services/database.service';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('UsersRepository (PostgreSQL)', () => {
    const make = (
        database: Pick<DatabaseService, 'client' | 'withTransaction'>,
    ): UsersRepository => new UsersRepository(database as DatabaseService);
    const values = (email: string) => ({
        email,
        displayName: 'A',
        passwordHash: 'h',
    });

    it('creates the user with default settings', async () => {
        await withIsolatedDatabase(async database => {
            const created = await make(database).create(
                values('a@example.com'),
            );

            expect(created?.settings).toMatchObject({
                lat: null,
                calcMethod: 'isna',
                madhab: 'shafi',
                highLatRule: 'middle_of_the_night',
                weekStartDow: 0,
                weeklyTargetMinutes: 1140,
                theme: 'system',
            });
            expect(created?.user).toMatchObject({
                locale: 'ar',
                emailVerifiedAt: null,
                onboardedAt: null,
            });
        });
    });

    it('stores and finds emails case-insensitively; a second email in another case is refused', async () => {
        await withIsolatedDatabase(async database => {
            const repository = make(database);
            const created = await repository.create(
                values('Mixed@Example.COM'),
            );

            expect(created?.user.email).toBe('mixed@example.com');
            expect(
                (await repository.findOneByEmail('MIXED@example.com'))?.user.id,
            ).toBe(created?.user.id);
            expect(
                await repository.create(values('mixed@EXAMPLE.com')),
            ).toBeNull();
        });
    });

    it('finds by Google subject after linking, and updates only the addressed user', async () => {
        await withIsolatedDatabase(async database => {
            const repository = make(database);
            const first = await repository.create(values('a@example.com'));
            const second = await repository.create(values('b@example.com'));
            if (!first || !second) {
                throw new Error('setup failed');
            }

            await repository.linkGoogle(first.user.id, 'g1');
            await repository.setPassword(first.user.id, 'new');
            expect(
                (await repository.setPassword(second.user.id, null))
                    ?.passwordHash,
            ).toBeNull();
            await repository.setPassword(second.user.id, 'h');
            await repository.markEmailVerified(first.user.id, new Date());
            await repository.updateProfile(first.user.id, {
                displayName: 'Changed',
            });
            await repository.markOnboarded(first.user.id, new Date());
            await repository.updateSettings(first.user.id, {
                lat: 36.7,
                lng: 3.05,
                timezone: 'Africa/Algiers',
            });

            const found = await repository.findOneByGoogleSub('g1');
            expect(found?.user).toMatchObject({
                id: first.user.id,
                displayName: 'Changed',
                passwordHash: 'new',
            });
            expect(found?.user.emailVerifiedAt).not.toBeNull();
            expect(found?.user.onboardedAt).not.toBeNull();
            expect(found?.settings).toMatchObject({
                lat: 36.7,
                lng: 3.05,
                timezone: 'Africa/Algiers',
            });

            const other = await repository.findOneById(second.user.id);
            expect(other?.user).toMatchObject({
                displayName: 'A',
                googleSub: null,
                emailVerifiedAt: null,
            });
            expect(other?.user).toMatchObject({
                passwordHash: 'h',
                onboardedAt: null,
            });
            expect(other?.settings).toMatchObject({
                lat: null,
                lng: null,
                timezone: null,
            });
        });
    });

    it('returns null for an unknown id and updates nothing', async () => {
        await withIsolatedDatabase(async database => {
            const repository = make(database);
            const missing = '00000000-0000-4000-8000-000000000000';

            expect(await repository.findOneById(missing)).toBeNull();
            expect(
                await repository.updateProfile(missing, { displayName: 'x' }),
            ).toBeNull();
            expect(
                await repository.updateSettings(missing, { city: 'x' }),
            ).toBeNull();
        });
    });
});
