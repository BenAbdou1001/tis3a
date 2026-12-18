import type { DatabaseService } from '@common/database/services/database.service';
import { AreasRepository } from '@modules/areas/repositories/areas.repository';
import { TasksRepository } from '@modules/tasks/repositories/tasks.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('TasksRepository (PostgreSQL)', () => {
    const as = (database: ITestDatabaseService): DatabaseService =>
        database as DatabaseService;
    const makeOwner = async (database: ITestDatabaseService, email: string) => {
        const created = await new UsersRepository(as(database)).create({
            email,
            displayName: 'A',
            passwordHash: 'h',
        });
        const userId = created?.user.id as string;
        const area = await new AreasRepository(as(database)).create(userId, {
            name: 'Work',
            swatch: 'violet',
            position: 0,
        });

        return { userId, areaId: area?.id as string };
    };
    const values = (areaId: string, title: string) => ({
        title,
        notes: null,
        areaId,
        subCategoryId: null,
        thisWeek: false,
        isGoal: false,
    });

    it('filters by area, this week, open and done in a range, for the owner only', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new TasksRepository(as(database));
            const { userId, areaId } = await makeOwner(
                database,
                'a@example.com',
            );
            const other = await makeOwner(database, 'b@example.com');
            const first = await repository.create(userId, values(areaId, 'A'));
            const second = await repository.create(userId, {
                ...values(areaId, 'B'),
                thisWeek: true,
            });
            await repository.update(userId, second.id, { doneAt: new Date() });
            await repository.create(other.userId, values(other.areaId, 'C'));

            const titles = async (filter: object) =>
                (await repository.findMany(userId, filter))
                    .map(t => t.title)
                    .sort(); // one transaction: equal created_at, order not defined

            expect(await titles({})).toEqual(['A', 'B']);
            expect(await titles({ thisWeek: true })).toEqual(['B']);
            expect(await titles({ thisWeek: false })).toEqual(['A']);
            expect(await titles({ open: true })).toEqual(['A']);
            const hour = 3_600_000;
            expect(
                await titles({
                    openOrDoneBetween: [
                        new Date(Date.now() - hour),
                        new Date(Date.now() + hour),
                    ],
                }),
            ).toEqual(['A', 'B']);
            expect(
                await titles({
                    openOrDoneBetween: [
                        new Date(Date.now() + hour),
                        new Date(Date.now() + 2 * hour),
                    ],
                }),
            ).toEqual(['A']);
            expect(await titles({ areaId: other.areaId })).toEqual([]);
            expect(
                await repository.findOneById(other.userId, first.id),
            ).toBeNull();
        });
    });

    it("never updates or deletes another user's task", async () => {
        await withIsolatedDatabase(async database => {
            const repository = new TasksRepository(as(database));
            const owner = await makeOwner(database, 'a@example.com');
            const other = await makeOwner(database, 'b@example.com');
            const task = await repository.create(
                owner.userId,
                values(owner.areaId, 'A'),
            );

            expect(
                await repository.update(other.userId, task.id, { title: 'X' }),
            ).toBeNull();
            expect(await repository.delete(other.userId, task.id)).toBe(false);
            expect(
                await repository.findOneById(owner.userId, task.id),
            ).toMatchObject({ title: 'A' });
            expect(await repository.delete(owner.userId, task.id)).toBe(true);
            expect(await repository.findMany(owner.userId, {})).toEqual([]);
        });
    });
});
