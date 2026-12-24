import type { DatabaseService } from '@common/database/services/database.service';
import { NotesRepository } from '@modules/notes/repositories/notes.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('NotesRepository (PostgreSQL)', () => {
    const as = (database: ITestDatabaseService): DatabaseService =>
        database as DatabaseService;
    const makeUser = async (database: ITestDatabaseService, email: string) =>
        (
            await new UsersRepository(as(database)).create({
                email,
                displayName: 'A',
                passwordHash: 'h',
            })
        )?.user.id as string;

    it('lists the open notes of the owner only, within the limit, and never touches another user’s', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new NotesRepository(as(database));
            const userId = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const first = await repository.create(userId, { text: 'A' });
            const second = await repository.create(userId, { text: 'B' });
            const foreign = await repository.create(other, { text: 'C' });
            await repository.update(userId, first.id, { doneAt: new Date() });

            expect(
                (await repository.findOpen(userId, 10)).map(({ id }) => id),
            ).toEqual([second.id]);
            expect(await repository.findOpen(userId, 0)).toEqual([]);
            expect(await repository.findOneById(userId, foreign.id)).toBeNull();
            expect(
                await repository.update(userId, foreign.id, { text: 'X' }),
            ).toBeNull();
            expect(await repository.delete(userId, foreign.id)).toBe(false);
            expect(await repository.delete(userId, second.id)).toBe(true);
        });
    });
});
