import { CacheService } from '@common/cache/services/cache.service';
import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { DatabaseUtil } from '@common/database/utils/database.util';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { AreasHasOpenTasksException } from '@modules/areas/exceptions/areas.has-open-tasks.exception';
import { AreasNameTakenException } from '@modules/areas/exceptions/areas.name-taken.exception';
import { AreasNotFoundException } from '@modules/areas/exceptions/areas.not-found.exception';
import type { AreasRepository } from '@modules/areas/repositories/areas.repository';
import { AreasUtil } from '@modules/areas/utils/areas.util';

describe('AreasDomain', () => {
    const areasRepository = {
        findActive: vi.fn(),
        findSubCategories: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        setPositions: vi.fn(),
        replaceSubCategories: vi.fn(),
        archive: vi.fn(),
        lockActive: vi.fn(),
        findAll: vi.fn(),
    };
    const databaseService = {
        withTransaction: vi.fn(
            async (callback: (tx: unknown) => Promise<unknown>) =>
                callback('tx'),
        ),
    };
    const domain = new AreasDomain(
        areasRepository as unknown as AreasRepository,
        new AreasUtil(),
        databaseService as unknown as DatabaseService,
        new DatabaseUtil(),
        new CacheService({ now: () => new Date() } as ClockService),
    );
    const work = { id: 'a', name: 'Work', swatch: 'violet', position: 0 };
    const study = { id: 'b', name: 'Study', swatch: 'slate', position: 3 };

    beforeEach(() => {
        vi.clearAllMocks();
        areasRepository.findActive.mockResolvedValue([work, study]);
        areasRepository.findSubCategories.mockResolvedValue([
            { id: 's', areaId: 'a', name: 'Email' },
        ]);
    });

    it('shares the list inside a read scope, but never inside a transaction', async () => {
        const cache = new CacheService({
            now: () => new Date(),
        } as ClockService);
        const scoped = new AreasDomain(
            areasRepository as unknown as AreasRepository,
            new AreasUtil(),
            databaseService as unknown as DatabaseService,
            new DatabaseUtil(),
            cache,
        );

        areasRepository.findAll.mockResolvedValue([
            { ...work, archivedAt: null },
            { ...study, archivedAt: new Date() },
        ]);

        await cache.readScope(async () => {
            const active = await scoped.getList('u');
            await scoped.getAll('u');
            await scoped.getList('u');
            await scoped.getList('u', 'tx' as never);

            // Outside a transaction the active list is the shared full list without archived areas.
            expect(active.map(area => area.id)).toEqual(['a']);
        });

        expect(areasRepository.findAll).toHaveBeenCalledTimes(1);
        expect(areasRepository.findActive).toHaveBeenCalledTimes(1);
        expect(areasRepository.findActive).toHaveBeenLastCalledWith('u', 'tx');
    });

    it('creates with the next swatch, placed after the last position', async () => {
        areasRepository.create.mockResolvedValue({ ...work, id: 'c' });

        await domain.create('u', { name: 'Health' });

        expect(areasRepository.create).toHaveBeenCalledWith(
            'u',
            { name: 'Health', swatch: 'ochre', position: 4 },
            'tx',
        );
    });

    it('keeps a given swatch', async () => {
        areasRepository.create.mockResolvedValue(work);

        await domain.create('u', { name: 'Health', swatch: 'violet' });

        expect(areasRepository.create.mock.calls[0]?.[1]).toMatchObject({
            swatch: 'violet',
        });
    });

    it('throws nameTaken when the repository reports a conflict on create', async () => {
        areasRepository.create.mockResolvedValue(null);

        await expect(domain.create('u', { name: 'work' })).rejects.toThrow(
            AreasNameTakenException,
        );
    });

    it('throws notFound for an area that is not an active one of the user', async () => {
        await expect(domain.update('u', 'zzz', { name: 'X' })).rejects.toThrow(
            AreasNotFoundException,
        );
        expect(areasRepository.update).not.toHaveBeenCalled();
    });

    it('throws notFound for a sub-category id of another area', async () => {
        await expect(
            domain.update('u', 'a', {
                subCategories: [{ id: 'other', name: 'X' }],
            }),
        ).rejects.toThrow(AreasNotFoundException);
        expect(areasRepository.replaceSubCategories).not.toHaveBeenCalled();
    });

    it('maps a unique violation on rename to nameTaken', async () => {
        areasRepository.update.mockRejectedValue({ code: '23505' });

        await expect(
            domain.update('u', 'a', { name: 'STUDY' }),
        ).rejects.toThrow(AreasNameTakenException);
    });

    it('moves the area and replaces the sub-categories', async () => {
        await domain.update('u', 'b', {
            position: 0,
            subCategories: [{ name: 'Exams' }],
        });

        expect(areasRepository.setPositions).toHaveBeenCalledWith(
            'u',
            ['b', 'a'],
            'tx',
        );
        expect(areasRepository.replaceSubCategories).toHaveBeenCalledWith(
            'u',
            'b',
            [{ name: 'Exams' }],
            'tx',
        );
        expect(areasRepository.update).not.toHaveBeenCalled();
    });

    it('holds an area against archiving with a key share lock inside the caller transaction', async () => {
        await domain.holdActive('u', 'a', 'tx' as never);

        expect(areasRepository.lockActive).toHaveBeenCalledWith(
            'u',
            'a',
            'key share',
            'tx',
        );
    });

    it('lists archived areas too, with their sub-categories', async () => {
        areasRepository.findAll.mockResolvedValue([work, study]);

        const areas = await domain.getAll('u');

        expect(areas.map(area => area.id)).toEqual(['a', 'b']);
        expect(areas[0]?.subCategories).toEqual([
            { id: 's', areaId: 'a', name: 'Email' },
        ]);
    });

    describe('archive', () => {
        it('fails closed without the open-task lookup', async () => {
            const bare = new AreasDomain(
                areasRepository as unknown as AreasRepository,
                new AreasUtil(),
                databaseService as unknown as DatabaseService,
                new DatabaseUtil(),
                new CacheService({ now: () => new Date() } as ClockService),
            );

            await expect(bare.archive('u', 'a')).rejects.toThrow(
                'Open-task lookup missing',
            );
            expect(areasRepository.archive).not.toHaveBeenCalled();
        });

        beforeEach(() => {
            areasRepository.lockActive.mockResolvedValue(true);
        });

        it('locks the row, then archives an active area without open tasks', async () => {
            domain.useOpenTasks(async () => []);

            await domain.archive('u', 'a');

            expect(areasRepository.lockActive).toHaveBeenCalledWith(
                'u',
                'a',
                'update',
                'tx',
            );

            expect(areasRepository.archive).toHaveBeenCalledWith(
                'u',
                'a',
                'tx',
            );
        });

        it('refuses an area with open tasks, listing them', async () => {
            const tasks = [{ id: 't', title: 'Draft' }];
            const lookup = vi.fn(async () => tasks);
            domain.useOpenTasks(lookup);

            const error = await domain.archive('u', 'a').catch(e => e);

            expect(error).toBeInstanceOf(AreasHasOpenTasksException);
            expect(error.metadata).toEqual({ tasks });
            expect(lookup).toHaveBeenCalledWith('u', 'a', 'tx');
            expect(areasRepository.archive).not.toHaveBeenCalled();
        });

        it('answers notFound for an area that is not an active one of the user', async () => {
            areasRepository.lockActive.mockResolvedValue(false);

            await expect(domain.archive('u', 'z')).rejects.toThrow(
                AreasNotFoundException,
            );
            expect(areasRepository.archive).not.toHaveBeenCalled();
        });
    });
});
