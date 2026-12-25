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

    it('reads the notes of a range of days, only the owner’s and not of an undone close', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new ClosesRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const note = (localDate: string, text: string) => ({
                ...values,
                localDate,
                note: text,
            });
            await repository.create(owner, note('2026-12-17', 'before'));
            await repository.create(owner, note('2026-12-18', 'first'));
            await repository.create(owner, note('2026-12-19', 'last'));
            await repository.create(other, note('2026-12-19', 'other'));
            const undone = await repository.create(
                owner,
                note('2026-12-20', 'undone'),
            );
            await repository.undo(owner, undone?.id as string, new Date());

            const notes = await repository.findNotes(
                owner,
                '2026-12-18',
                '2026-12-20',
            );

            expect(new Set(notes.map(close => close.note))).toEqual(
                new Set(['first', 'last']),
            );
        });
    });

    it('queues share images: one claim per attempt, reads scoped to the owner, the PNG once done, and the purge', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new ClosesRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const other = await makeUser(database, 'b@example.com');
            const close = await repository.create(owner, values);
            const closeId = close?.id as string;
            const past = new Date('2000-01-01T00:00:00.000Z');
            const future = new Date('2999-01-01T00:00:00.000Z');

            const image = await repository.createImage(
                owner,
                { closeId },
                'story',
                new Date(),
            );
            expect(image).toMatchObject({ status: 'pending', attempts: 0 });
            expect(image).not.toHaveProperty('png');
            expect(await repository.findImage(other, image.id)).toBeNull();
            expect(
                await repository.findLatestImage(
                    other,
                    { closeId },
                    'story',
                    past,
                ),
            ).toBeNull();
            expect(
                await repository.findLatestImage(
                    owner,
                    { closeId },
                    'post',
                    past,
                ),
            ).toBeNull();
            expect(
                (await repository.findDueImages(10)).map(({ id }) => id),
            ).toContain(image.id);

            expect(await repository.claimImage(image.id, 0)).toMatchObject({
                attempts: 1,
            });
            expect(await repository.claimImage(image.id, 0)).toBeNull();
            expect(await repository.findImagePng(image.id)).toBeNull();

            await repository.completeImage(image.id, 0, Buffer.from('stale'));
            expect(await repository.findImagePng(image.id)).toBeNull();
            await repository.completeImage(image.id, 1, Buffer.from('png'));
            expect(await repository.findImage(owner, image.id)).toMatchObject({
                status: 'ready',
            });
            expect((await repository.findImagePng(image.id))?.toString()).toBe(
                'png',
            );
            expect(
                await repository.findLatestImage(
                    owner,
                    { closeId },
                    'story',
                    past,
                ),
            ).toMatchObject({ id: image.id });
            expect(
                await repository.findLatestImage(
                    owner,
                    { closeId },
                    'story',
                    future,
                ),
            ).toBeNull();

            const failed = await repository.createImage(
                owner,
                { closeId },
                'post',
                new Date(),
            );
            await repository.claimImage(failed.id, 0);
            await repository.failImage(failed.id, 1, 'boom', true);
            expect(await repository.findImage(owner, failed.id)).toMatchObject({
                status: 'failed',
                error: 'boom',
            });
            expect(
                await repository.findLatestImage(
                    owner,
                    { closeId },
                    'post',
                    past,
                ),
            ).toBeNull();

            expect(await repository.purgeExpiredImages(past)).toBe(0);
            // The purge is global: rows other specs left in the test database go too.
            expect(
                await repository.purgeExpiredImages(future),
            ).toBeGreaterThanOrEqual(2);
            expect(await repository.findImage(owner, image.id)).toBeNull();
            expect(await repository.findImage(owner, failed.id)).toBeNull();
        });
    });

    it('keeps the image of a week apart from the closes, and deletes it with them when starting fresh', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new ClosesRepository(as(database));
            const owner = await makeUser(database, 'a@example.com');
            const past = new Date('2000-01-01T00:00:00.000Z');
            const week = { weekStart: '2026-12-14', weekEnd: '2026-12-20' };

            const image = await repository.createImage(
                owner,
                week,
                'story',
                new Date(),
            );
            expect(image).toMatchObject({ closeId: null, ...week });
            await repository.claimImage(image.id, 0);
            await repository.completeImage(image.id, 1, Buffer.from('png'));

            expect(
                await repository.findLatestImage(owner, week, 'story', past),
            ).toMatchObject({ id: image.id });
            expect(
                await repository.findLatestImage(
                    owner,
                    { ...week, weekStart: '2026-12-07' },
                    'story',
                    past,
                ),
            ).toBeNull();
            expect((await repository.findImagePng(image.id))?.toString()).toBe(
                'png',
            );

            await repository.deleteAll(owner);
            expect(await repository.findImagePng(image.id)).toBeNull();
        });
    });
});
