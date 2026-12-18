import type { DatabaseService } from '@common/database/services/database.service';
import { AreasRepository } from '@modules/areas/repositories/areas.repository';
import { SessionsRepository } from '@modules/sessions/repositories/sessions.repository';
import { TasksRepository } from '@modules/tasks/repositories/tasks.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';
import type { ITestDatabaseService } from '@testint/support/isolation';

describe('SessionsRepository (PostgreSQL)', () => {
    const as = (database: ITestDatabaseService): DatabaseService =>
        database as DatabaseService;
    const at = (hhmm: string) => new Date(`2026-12-16T${hhmm}:00.000Z`);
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
    const values = (
        areaId: string,
        startedAt: Date,
        minutes: number,
        taskId: string | null = null,
    ) => ({
        areaId,
        subCategoryId: null,
        taskId,
        startedAt,
        minutes,
        localDate: startedAt.toISOString().slice(0, 10),
        block: 'after_fajr' as const,
        source: 'manual' as const,
    });

    it('finds an overlap only when a minute is shared, and only among non-deleted sessions of the user', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SessionsRepository(as(database));
            const { userId, areaId } = await makeOwner(
                database,
                'a@example.com',
            );
            const other = await makeOwner(database, 'b@example.com');
            // 09:00–10:00.
            const session = await repository.create(
                userId,
                values(areaId, at('09:00'), 60),
            );
            await repository.create(
                other.userId,
                values(other.areaId, at('11:00'), 60),
            );

            expect(
                await repository.findOverlap(userId, at('08:00'), at('09:00')),
            ).toBeNull();
            expect(
                await repository.findOverlap(userId, at('10:00'), at('10:30')),
            ).toBeNull();
            expect(
                (await repository.findOverlap(userId, at('09:59'), at('10:30')))
                    ?.id,
            ).toBe(session.id);
            expect(
                (await repository.findOverlap(userId, at('08:00'), at('12:00')))
                    ?.id,
            ).toBe(session.id);
            expect(
                await repository.findOverlap(userId, at('11:00'), at('11:30')),
            ).toBeNull();

            await repository.softDelete(userId, session.id, at('12:00'));
            expect(
                await repository.findOverlap(userId, at('09:00'), at('10:00')),
            ).toBeNull();
        });
    });

    it('lists non-deleted sessions by local date, oldest first, for the owner only', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SessionsRepository(as(database));
            const { userId, areaId } = await makeOwner(
                database,
                'a@example.com',
            );
            const other = await makeOwner(database, 'b@example.com');
            const late = await repository.create(
                userId,
                values(areaId, at('15:00'), 30),
            );
            const early = await repository.create(
                userId,
                values(areaId, at('08:00'), 30),
            );
            const gone = await repository.create(
                userId,
                values(areaId, at('12:00'), 30),
            );
            await repository.softDelete(userId, gone.id, at('16:00'));
            await repository.create(
                other.userId,
                values(other.areaId, at('09:00'), 30),
            );

            expect(
                (
                    await repository.findByDates(
                        userId,
                        '2026-12-16',
                        '2026-12-16',
                    )
                ).map(s => s.id),
            ).toEqual([early.id, late.id]);
            expect(
                await repository.findByDates(
                    userId,
                    '2026-12-17',
                    '2026-12-20',
                ),
            ).toEqual([]);
        });
    });

    it("soft-deletes and restores the owner's session unchanged, never another user's", async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SessionsRepository(as(database));
            const { userId, areaId } = await makeOwner(
                database,
                'a@example.com',
            );
            const other = await makeOwner(database, 'b@example.com');
            const session = await repository.create(
                userId,
                values(areaId, at('09:00'), 45),
            );

            expect(
                await repository.softDelete(
                    other.userId,
                    session.id,
                    at('10:00'),
                ),
            ).toBe(false);
            expect(
                await repository.softDelete(userId, session.id, at('10:00')),
            ).toBe(true);
            expect(
                await repository.softDelete(userId, session.id, at('10:00')),
            ).toBe(false);
            expect(
                await repository.findOneDeleted(
                    other.userId,
                    session.id,
                    at('00:00'),
                ),
            ).toBeNull();
            expect(
                await repository.findOneDeleted(
                    userId,
                    session.id,
                    at('10:01'),
                ),
            ).toBeNull();
            expect(
                (
                    await repository.findOneDeleted(
                        userId,
                        session.id,
                        at('10:00'),
                    )
                )?.id,
            ).toBe(session.id);

            expect(await repository.restore(userId, session.id)).toEqual(
                session,
            );
        });
    });

    it('counts non-deleted sessions per task and keeps a session when its task is deleted', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SessionsRepository(as(database));
            const tasks = new TasksRepository(as(database));
            const { userId, areaId } = await makeOwner(
                database,
                'a@example.com',
            );
            const task = await tasks.create(userId, {
                title: 'Draft',
                notes: null,
                areaId,
                subCategoryId: null,
                thisWeek: true,
                isGoal: false,
            });
            const kept = await repository.create(
                userId,
                values(areaId, at('09:00'), 50, task.id),
            );
            const gone = await repository.create(
                userId,
                values(areaId, at('11:00'), 20, task.id),
            );
            await repository.softDelete(userId, gone.id, at('12:00'));

            expect(await repository.countByTask(userId, [task.id])).toEqual(
                new Map([[task.id, 1]]),
            );
            expect(await repository.countByTask(userId, [])).toEqual(new Map());

            await tasks.delete(userId, task.id);
            const [after] = await repository.findByDates(
                userId,
                '2026-12-16',
                '2026-12-16',
            );
            expect(after).toEqual({ ...kept, taskId: null });
        });
    });

    it('purges, for every user, only sessions deleted before the cut-off', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new SessionsRepository(as(database));
            const a = await makeOwner(database, 'a@example.com');
            const b = await makeOwner(database, 'b@example.com');
            const old = await repository.create(
                a.userId,
                values(a.areaId, at('08:00'), 30),
            );
            const recent = await repository.create(
                b.userId,
                values(b.areaId, at('09:00'), 30),
            );
            await repository.create(
                a.userId,
                values(a.areaId, at('10:00'), 30),
            );
            await repository.softDelete(a.userId, old.id, at('11:00'));
            await repository.softDelete(b.userId, recent.id, at('13:00'));

            expect(await repository.purgeDeleted(at('12:00'))).toBe(1);
            expect(
                await repository.findOneDeleted(a.userId, old.id, at('00:00')),
            ).toBeNull();
            expect(
                await repository.findOneDeleted(
                    b.userId,
                    recent.id,
                    at('00:00'),
                ),
            ).not.toBeNull();
        });
    });
});
