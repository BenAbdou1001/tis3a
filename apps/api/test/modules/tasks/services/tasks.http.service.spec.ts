import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { TasksHttpService } from '@modules/tasks/services/tasks.http.service';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('TasksHttpService', () => {
    const tasksDomain = { getList: vi.fn() };
    const service = new TasksHttpService(
        tasksDomain as unknown as TasksDomain,
        new TasksUtil(),
    );

    it('maps the domain list to wire DTOs under data', async () => {
        const at = new Date('2026-12-14T08:00:00.000Z');
        tasksDomain.getList.mockResolvedValue([
            {
                id: 't',
                userId: 'u',
                areaId: 'a',
                subCategoryId: null,
                title: 'Read',
                notes: 'p. 12',
                thisWeek: true,
                isGoal: true,
                doneAt: null,
                createdAt: at,
                updatedAt: at,
                state: 'pending',
            },
        ]);

        const result = await service.getList('u', { thisWeek: true });

        expect(tasksDomain.getList).toHaveBeenCalledWith('u', {
            thisWeek: true,
        });
        expect(result).toEqual({
            data: [
                {
                    id: 't',
                    title: 'Read',
                    notes: 'p. 12',
                    areaId: 'a',
                    subCategoryId: null,
                    thisWeek: true,
                    isGoal: true,
                    doneAt: null,
                    state: 'pending',
                },
            ],
        });
    });
});
