import type { DatabaseService } from '@common/database/services/database.service';
import { HabitsRepository } from '@modules/habits/repositories/habits.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('HabitsRepository (PostgreSQL)', () => {
    const as = (database: ITestDatabaseService): DatabaseService =>
        database as DatabaseService;
    const makeUser = async (
        database: ITestDatabaseService,
        email: string,
    ): Promise<string> => {
        const created = await new UsersRepository(as(database)).create({
            email,
            displayName: 'H',
            passwordHash: 'h',
        });

        return created?.user.id as string;
    };
    const habit = {
        name: 'Quran',
        swatch: 'teal' as const,
        block: 'before_asr' as const,
        minutes: 60 as const,
        startsOn: '2026-12-20',
    };
    const check = (habitId: string) => ({
        habitId,
        localDate: '2026-12-19',
        checkedAt: new Date('2026-12-19T13:00:00.000Z'),
        late: true,
    });

    it('places each new habit last among the active ones of its user', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new HabitsRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');

            const first = await repository.create(owner, habit);
            expect(first.startsOn).toBe('2026-12-20');
            const second = await repository.create(owner, habit);
            const elsewhere = await repository.create(other, habit);

            expect([
                first.position,
                second.position,
                elsewhere.position,
            ]).toEqual([0, 1, 0]);
        });
    });

    it('stores a check once a day, only on an active habit of the same user', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new HabitsRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const active = await repository.create(owner, habit);
            const archived = await repository.create(owner, habit);
            await repository.archive(owner, archived.id);

            expect(
                await repository.createCheck(owner, check(active.id)),
            ).toMatchObject({
                habitId: active.id,
                userId: owner,
                localDate: '2026-12-19',
                late: true,
            });
            expect(
                await repository.createCheck(owner, check(active.id)),
            ).toBeNull();
            expect(
                await repository.createCheck(owner, check(archived.id)),
            ).toBeNull();
            expect(
                await repository.createCheck(other, check(active.id)),
            ).toBeNull();
            expect(await repository.findChecks(owner)).toEqual([
                { habitId: active.id, localDate: '2026-12-19', late: true },
            ]);
            expect(await repository.findChecks(owner, archived.id)).toEqual([]);
            expect(await repository.findChecks(other)).toHaveLength(0);

            // An archived habit keeps its checks, but they leave the reads.
            await repository.archive(owner, active.id);
            expect(await repository.findChecks(owner)).toEqual([]);
        });
    });
});
