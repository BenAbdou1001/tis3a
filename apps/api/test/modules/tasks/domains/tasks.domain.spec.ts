import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { TasksAreaMismatchException } from '@modules/tasks/exceptions/tasks.area-mismatch.exception';
import { TasksNotFoundException } from '@modules/tasks/exceptions/tasks.not-found.exception';
import type { TasksRepository } from '@modules/tasks/repositories/tasks.repository';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('TasksDomain', () => {
    const tasksRepository = {
        findMany: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    };
    const areasDomain = {
        getList: vi.fn(),
        useOpenTasks: vi.fn(),
        holdActive: vi.fn(),
    };
    const databaseService = {
        withTransaction: vi.fn(
            async (callback: (tx: unknown) => Promise<unknown>) =>
                callback('tx'),
        ),
    };
    const domain = new TasksDomain(
        tasksRepository as unknown as TasksRepository,
        new TasksUtil(),
        areasDomain as unknown as AreasDomain,
        databaseService as unknown as DatabaseService,
        { now: () => now } as unknown as ClockService,
    );
    const task = {
        id: 't',
        areaId: 'a',
        subCategoryId: 's1',
        title: 'Read',
        notes: null,
        thisWeek: false,
        isGoal: false,
        doneAt: null,
    };
    const doneAt = new Date('2026-12-14T08:00:00.000Z');
    const now = new Date('2026-12-17T09:30:00.000Z');

    beforeEach(() => {
        vi.clearAllMocks();
        areasDomain.getList.mockResolvedValue([
            { id: 'a', subCategories: [{ id: 's1' }] },
            { id: 'b', subCategories: [{ id: 's2' }] },
        ]);
        tasksRepository.findOneById.mockResolvedValue(task);
        tasksRepository.create.mockImplementation(async (_u, values) => ({
            ...task,
            ...values,
        }));
        tasksRepository.update.mockImplementation(async (_u, _id, values) => ({
            ...task,
            ...values,
        }));
    });

    it('lists with the filters and a derived state', async () => {
        tasksRepository.findMany.mockResolvedValue([
            task,
            { ...task, id: 'd', doneAt },
        ]);

        const result = await domain.getList('u', { open: false });

        expect(tasksRepository.findMany).toHaveBeenCalledWith(
            'u',
            { open: false },
            undefined,
        );
        expect(result.map(({ state }) => state)).toEqual(['pending', 'done']);
    });

    it('reads parked when the area has 0 points (or none) in the current plan, unless done', async () => {
        tasksRepository.findMany.mockResolvedValue([
            task,
            { ...task, id: 'b', areaId: 'b' },
            { ...task, id: 'c', areaId: 'c' },
            { ...task, id: 'd', doneAt },
        ]);
        const lookup = vi.fn().mockResolvedValue(
            new Map([
                ['a', 0],
                ['b', 9],
            ]),
        );
        domain.useAreaPoints(lookup);

        const result = await domain.getList('u', {});

        expect(lookup).toHaveBeenCalledWith('u');
        expect(result.map(({ state }) => state)).toEqual([
            'parked',
            'pending',
            'parked',
            'done',
        ]);

        lookup.mockResolvedValue(undefined);
        const withoutPlan = await domain.getList('u', {});
        expect(withoutPlan.map(({ state }) => state)).toEqual([
            'pending',
            'pending',
            'pending',
            'done',
        ]);
        domain.useAreaPoints(async () => undefined);
    });

    it('reads a task with sessions in progress from the registered counts, unless done', async () => {
        tasksRepository.findMany.mockResolvedValue([
            { ...task, id: 'busy' },
            { ...task, id: 'idle' },
            { ...task, id: 'finished', doneAt },
        ]);
        const lookup = vi.fn().mockResolvedValue(
            new Map([
                ['busy', 2],
                ['finished', 1],
            ]),
        );
        domain.useSessionCounts(lookup);

        const result = await domain.getList('u', {});

        expect(lookup).toHaveBeenCalledWith('u', ['busy', 'idle', 'finished']);
        expect(result.map(({ state }) => state)).toEqual([
            'in_progress',
            'pending',
            'done',
        ]);
        domain.useSessionCounts(async () => new Map());
    });

    it('skips the session counts inside an outer transaction', async () => {
        const lookup = vi.fn().mockResolvedValue(new Map([['t', 1]]));
        domain.useSessionCounts(lookup);

        const created = await domain.create(
            'u',
            { title: 'Read', areaId: 'a' },
            'outer' as never,
        );

        expect(lookup).not.toHaveBeenCalled();
        expect(created.state).toBe('pending');
        domain.useSessionCounts(async () => new Map());
    });

    it('creates with defaults inside the area check', async () => {
        await domain.create('u', { title: 'Read', areaId: 'a', notes: '' });

        expect(tasksRepository.create).toHaveBeenCalledWith(
            'u',
            {
                title: 'Read',
                areaId: 'a',
                notes: null,
                subCategoryId: null,
                thisWeek: false,
                isGoal: false,
            },
            'tx',
        );
        // Holds the area before reading it, so an archive cannot slip in between.
        expect(areasDomain.holdActive).toHaveBeenCalledWith('u', 'a', 'tx');
        expect(areasDomain.holdActive.mock.invocationCallOrder[0]).toBeLessThan(
            areasDomain.getList.mock.invocationCallOrder[0] ?? 0,
        );
    });

    it('refuses an area that is not one of the user', async () => {
        await expect(
            domain.create('u', { title: 'Read', areaId: 'x' }),
        ).rejects.toThrow(TasksNotFoundException);
        expect(tasksRepository.create).not.toHaveBeenCalled();
    });

    it('refuses a sub-category of another area with areaMismatch, an unknown one with notFound', async () => {
        await expect(
            domain.create('u', {
                title: 'Read',
                areaId: 'a',
                subCategoryId: 's2',
            }),
        ).rejects.toThrow(TasksAreaMismatchException);
        await expect(
            domain.update('u', 't', { subCategoryId: 'zz' }),
        ).rejects.toThrow(TasksNotFoundException);
    });

    it('clears the sub-category when only the area changes', async () => {
        await domain.update('u', 't', { areaId: 'b' });

        expect(tasksRepository.update).toHaveBeenCalledWith(
            'u',
            't',
            { areaId: 'b', subCategoryId: null },
            'tx',
        );
    });

    it('sets doneAt on done, keeps the first doneAt, clears it on undone (checking the area is still active)', async () => {
        const result = await domain.update('u', 't', { done: true });
        expect(result.state).toBe('done');
        expect(tasksRepository.update.mock.calls[0]?.[2].doneAt).toBe(now);

        tasksRepository.findOneById.mockResolvedValue({ ...task, doneAt });
        await domain.update('u', 't', { done: true });
        expect(tasksRepository.update.mock.calls[1]?.[2].doneAt).toBe(doneAt);

        await domain.update('u', 't', { done: false, notes: '' });
        expect(tasksRepository.update.mock.calls[2]?.[2]).toMatchObject({
            doneAt: null,
            notes: null,
        });
        // Only the reopen checks the area: a done task must not come back open in an archived area.
        expect(areasDomain.getList).toHaveBeenCalledTimes(1);
        expect(areasDomain.holdActive).toHaveBeenCalledWith('u', 'a', 'tx');
    });

    it('throws notFound on update or delete of a task that is not the user', async () => {
        tasksRepository.findOneById.mockResolvedValue(null);
        tasksRepository.delete.mockResolvedValue(false);

        await expect(domain.update('u', 't', { title: 'X' })).rejects.toThrow(
            TasksNotFoundException,
        );
        await expect(domain.delete('u', 't')).rejects.toThrow(
            TasksNotFoundException,
        );
    });

    it("registers the area's open tasks, as id and title, for archiving", async () => {
        tasksRepository.findMany.mockResolvedValue([
            { id: 't', title: 'Draft', areaId: 'a', doneAt: null },
        ]);

        domain.onApplicationBootstrap();
        const lookup = areasDomain.useOpenTasks.mock.calls[0]?.[0] as (
            userId: string,
            areaId: string,
            tx: unknown,
        ) => Promise<unknown>;

        await expect(lookup('u', 'a', 'tx')).resolves.toEqual([
            { id: 't', title: 'Draft' },
        ]);
        expect(tasksRepository.findMany).toHaveBeenCalledWith(
            'u',
            { areaId: 'a', open: true },
            'tx',
        );
    });
});
