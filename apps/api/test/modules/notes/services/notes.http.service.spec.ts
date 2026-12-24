import type { NotesDomain } from '@modules/notes/domains/notes.domain';
import { NotesHttpService } from '@modules/notes/services/notes.http.service';
import { NotesUtil } from '@modules/notes/utils/notes.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('NotesHttpService', () => {
    const notesDomain = { getList: vi.fn(), toTask: vi.fn() };
    const service = new NotesHttpService(
        notesDomain as unknown as NotesDomain,
        new NotesUtil(),
        new TasksUtil(),
    );
    const at = new Date('2026-12-14T08:00:00.000Z');

    it('maps the domain list to wire DTOs under data', async () => {
        notesDomain.getList.mockResolvedValue([
            {
                id: 'n',
                userId: 'u',
                areaId: 'a',
                text: 'Call Sara',
                doneAt: null,
                createdAt: at,
                updatedAt: at,
            },
        ]);

        expect(await service.getList('u')).toEqual({
            data: [
                {
                    id: 'n',
                    text: 'Call Sara',
                    areaId: 'a',
                    createdAt: at.toISOString(),
                    doneAt: null,
                },
            ],
        });
    });

    it('answers the new task when a note becomes one', async () => {
        notesDomain.toTask.mockResolvedValue({
            id: 't',
            title: 'Call Sara',
            doneAt: null,
            state: 'pending',
        });

        const result = await service.toTask('u', 'n', {});

        expect(notesDomain.toTask).toHaveBeenCalledWith('u', 'n', {});
        expect(result.data).toMatchObject({ id: 't', title: 'Call Sara' });
    });
});
