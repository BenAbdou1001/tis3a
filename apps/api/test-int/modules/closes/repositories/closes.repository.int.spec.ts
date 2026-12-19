import type { DatabaseService } from '@common/database/services/database.service';
import { ClosesRepository } from '@modules/closes/repositories/closes.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('ClosesRepository (PostgreSQL)', () => {
    const as = (database: ITestDatabaseService): DatabaseService =>
        database as DatabaseService;
    const makeUser = async (
        database: ITestDatabaseService,
        email: string,
    ): Promise<string> => {
        const created = await new UsersRepository(as(database)).create({
            email,
            displayName: 'C',
            passwordHash: 'h',
        });

        return created?.user.id as string;
    };
    const values = {
        localDate: '2026-12-19',
        mode: 'quiet' as const,
        note: null,
        locksAt: new Date('2026-12-20T05:20:00.000Z'),
    };

    it('keeps one close per user and day, and reads and deletes only the owner’s', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new ClosesRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');

            const close = await repository.create(owner, values);
            expect(close).toMatchObject({ userId: owner, mode: 'quiet' });
            expect(await repository.create(owner, values)).toBeNull();
            expect(await repository.create(other, values)).not.toBeNull();

            const id = close?.id as string;
            expect(await repository.findOneById(other, id)).toBeNull();
            expect(
                await repository.findOneByDate(owner, '2026-12-19'),
            ).toMatchObject({ id });

            const at = new Date('2026-12-19T21:00:00.000Z');
            await repository.undo(other, id, at);
            expect(await repository.findOneById(owner, id)).not.toBeNull();
            await repository.undo(owner, id, at);
            expect(await repository.findOneById(owner, id)).toBeNull();
            expect(await repository.create(owner, values)).not.toBeNull();
        });
    });
});
