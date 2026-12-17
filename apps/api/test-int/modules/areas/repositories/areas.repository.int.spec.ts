import type { DatabaseService } from '@common/database/services/database.service';
import { AreasRepository } from '@modules/areas/repositories/areas.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('AreasRepository (PostgreSQL)', () => {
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

    it('returns null on a case-insensitive duplicate name of the same user only', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AreasRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const area = {
                name: 'Work',
                swatch: 'violet' as const,
                position: 0,
            };

            expect(await repository.create(owner, area)).not.toBeNull();
            expect(
                await repository.create(owner, { ...area, name: 'WORK' }),
            ).toBeNull();
            expect(await repository.create(other, area)).not.toBeNull();
            expect(await repository.findActive(owner)).toHaveLength(1);
        });
    });

    it('replaces sub-categories as a full list: keeps ids, swaps names, deletes the missing, adds the new', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AreasRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const area = await repository.create(owner, {
                name: 'Work',
                swatch: 'violet',
                position: 0,
            });
            const areaId = area?.id as string;
            await repository.replaceSubCategories(owner, areaId, [
                { name: 'Email' },
                { name: 'Calls' },
                { name: 'Admin' },
            ]);
            const [email, calls] = await repository.findSubCategories(owner, [
                areaId,
            ]);

            await repository.replaceSubCategories(owner, areaId, [
                { id: calls?.id, name: 'Email' },
                { id: email?.id, name: 'Calls' },
                { name: 'Reports' },
            ]);

            const after = await repository.findSubCategories(owner, [areaId]);
            expect(after.map(({ id, name }) => ({ id, name }))).toEqual([
                { id: calls?.id, name: 'Email' },
                { id: email?.id, name: 'Calls' },
                { id: expect.any(String), name: 'Reports' },
            ]);
        });
    });

    it("never reads or changes another user's rows", async () => {
        await withIsolatedDatabase(async database => {
            const repository = new AreasRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const area = await repository.create(owner, {
                name: 'Work',
                swatch: 'violet',
                position: 0,
            });
            const areaId = area?.id as string;
            await repository.replaceSubCategories(owner, areaId, [
                { name: 'Email' },
            ]);

            await repository.update(other, areaId, { name: 'Hacked' });
            await repository.setPositions(other, [areaId, areaId]);
            await repository.replaceSubCategories(other, areaId, []);

            expect(await repository.findActive(other)).toEqual([]);
            expect(await repository.findSubCategories(other, [areaId])).toEqual(
                [],
            );
            expect(await repository.findActive(owner)).toMatchObject([
                { name: 'Work', position: 0 },
            ]);
            expect(
                await repository.findSubCategories(owner, [areaId]),
            ).toHaveLength(1);
        });
    });
});
