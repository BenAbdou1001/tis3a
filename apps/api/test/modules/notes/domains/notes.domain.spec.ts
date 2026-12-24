import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import { NotesDomain } from '@modules/notes/domains/notes.domain';
import { NotesAreaRequiredException } from '@modules/notes/exceptions/notes.area-required.exception';
import { NotesNotFoundException } from '@modules/notes/exceptions/notes.not-found.exception';
import type { NotesRepository } from '@modules/notes/repositories/notes.repository';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';

describe('NotesDomain', () => {
    const now = new Date('2026-12-17T09:30:00.000Z');
    const earlier = new Date('2026-12-14T08:00:00.000Z');
    const note = { id: 'n', areaId: 'a', text: 'Call Sara', doneAt: null };
    const notesRepository = {
        findOpen: vi.fn(),
        findOneById: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
    };
    const areasDomain = { getList: vi.fn(), holdActive: vi.fn() };
    const tasksDomain = { create: vi.fn() };
    const domain = new NotesDomain(
        notesRepository as unknown as NotesRepository,
        areasDomain as unknown as AreasDomain,
        tasksDomain as unknown as TasksDomain,
        {
            withTransaction: async (run: (tx: unknown) => Promise<unknown>) =>
                run('tx'),
        } as unknown as DatabaseService,
        { now: () => now } as unknown as ClockService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        areasDomain.getList.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
        notesRepository.findOneById.mockResolvedValue(note);
        notesRepository.update.mockImplementation(async (_u, _id, values) => ({
            ...note,
            ...values,
        }));
        tasksDomain.create.mockResolvedValue({ id: 't' });
    });

    it('writes a note on an area, or a general one without', async () => {
        await domain.create('u', { text: 'Call Sara', areaId: 'a' });
        await domain.create('u', { text: 'Milk' });

        expect(notesRepository.create.mock.calls).toEqual([
            ['u', { text: 'Call Sara', areaId: 'a' }, 'tx'],
            ['u', { text: 'Milk', areaId: null }, 'tx'],
        ]);
    });

    it('refuses an area that is not an active one of the user', async () => {
        await expect(
            domain.create('u', { text: 'x', areaId: 'z' }),
        ).rejects.toThrow(NotesNotFoundException);
        await expect(domain.update('u', 'n', { areaId: 'z' })).rejects.toThrow(
            NotesNotFoundException,
        );
        expect(notesRepository.create).not.toHaveBeenCalled();
        expect(notesRepository.update).not.toHaveBeenCalled();
    });

    it('ticks off once, keeps the first instant, and brings back', async () => {
        expect((await domain.update('u', 'n', { done: true })).doneAt).toBe(
            now,
        );
        notesRepository.findOneById.mockResolvedValue({
            ...note,
            doneAt: earlier,
        });
        expect((await domain.update('u', 'n', { done: true })).doneAt).toBe(
            earlier,
        );
        expect(
            (await domain.update('u', 'n', { done: false })).doneAt,
        ).toBeNull();
    });

    it('answers not found for a missing note', async () => {
        notesRepository.findOneById.mockResolvedValue(null);
        notesRepository.delete.mockResolvedValue(false);

        await expect(domain.update('u', 'n', {})).rejects.toThrow(
            NotesNotFoundException,
        );
        await expect(domain.delete('u', 'n')).rejects.toThrow(
            NotesNotFoundException,
        );
        await expect(domain.toTask('u', 'n', {})).rejects.toThrow(
            NotesNotFoundException,
        );
    });

    it('turns a note into a task of this week and ticks it off in one transaction', async () => {
        await domain.toTask('u', 'n', {});

        expect(tasksDomain.create).toHaveBeenCalledWith(
            'u',
            { title: 'Call Sara', areaId: 'a', thisWeek: true },
            'tx',
        );
        expect(notesRepository.update).toHaveBeenCalledWith(
            'u',
            'n',
            { doneAt: now },
            'tx',
        );
    });

    it('needs an area for a general note, and never turns one note into two tasks', async () => {
        notesRepository.findOneById.mockResolvedValue({
            ...note,
            areaId: null,
        });
        await expect(domain.toTask('u', 'n', {})).rejects.toThrow(
            NotesAreaRequiredException,
        );
        await domain.toTask('u', 'n', { areaId: 'b' });
        expect(tasksDomain.create.mock.calls[0]?.[1].areaId).toBe('b');

        notesRepository.findOneById.mockResolvedValue({ ...note, doneAt: now });
        await expect(domain.toTask('u', 'n', {})).rejects.toThrow(
            NotesNotFoundException,
        );
        expect(tasksDomain.create).toHaveBeenCalledOnce();
    });
});
