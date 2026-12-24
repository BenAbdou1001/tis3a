import type { DatabaseService } from '@common/database/services/database.service';
import type { IDaypartsSave } from '@modules/dayparts/interfaces/dayparts.interface';
import { DaypartsRepository } from '@modules/dayparts/repositories/dayparts.repository';
import { UsersRepository } from '@modules/users/repositories/users.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('DaypartsRepository (PostgreSQL)', () => {
    it('keeps one row per block and day, its start and suggestion from the first save, for the owner only', async () => {
        await withIsolatedDatabase(async database => {
            const service = database as DatabaseService;
            const makeUser = async (email: string) =>
                (
                    await new UsersRepository(service).create({
                        email,
                        displayName: 'A',
                        passwordHash: 'h',
                    })
                )?.user.id as string;
            const repository = new DaypartsRepository(service);
            const userId = await makeUser('a@example.com');
            const other = await makeUser('b@example.com');
            const first: IDaypartsSave = {
                userId,
                localDate: '2026-12-16',
                block: 'after_fajr',
                startMinute: 410,
                parts: [{ areaId: null, minutes: 30 }],
                suggestedType: 'focus',
                suggestedAreaId: null,
            };
            await repository.save(first);
            await repository.save({ ...first, localDate: '2026-12-17' });
            await repository.save({ ...first, userId: other });

            const again = await repository.save({
                ...first,
                startMinute: 500,
                suggestedType: 'rest',
                parts: [],
            });

            expect(again).toMatchObject({
                startMinute: 410,
                suggestedType: 'focus',
                parts: [],
            });
            expect(await repository.findByDate(userId, '2026-12-16')).toEqual([
                again,
            ]);
            expect(
                (
                    await repository.findByRange(
                        userId,
                        '2026-12-14',
                        '2026-12-17',
                    )
                )
                    .map(row => row.localDate)
                    .toSorted(),
            ).toEqual(['2026-12-16', '2026-12-17']);
            expect(
                await repository.findByRange(
                    userId,
                    '2026-12-18',
                    '2026-12-20',
                ),
            ).toEqual([]);
            await repository.delete(first);
            expect(await repository.findByDate(userId, '2026-12-16')).toEqual(
                [],
            );
            expect(
                await repository.findByDate(userId, '2026-12-17'),
            ).toHaveLength(1);
            expect(
                await repository.findByDate(other, '2026-12-16'),
            ).toHaveLength(1);
        });
    });
});
