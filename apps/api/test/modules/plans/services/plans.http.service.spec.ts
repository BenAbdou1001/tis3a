import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansHttpService } from '@modules/plans/services/plans.http.service';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('PlansHttpService', () => {
    const plansDomain = { getOne: vi.fn(), create: vi.fn() };
    const service = new PlansHttpService(
        plansDomain as unknown as PlansDomain,
        new PlansUtil(),
        new TasksUtil(),
    );
    const detail = {
        plan: {
            weekStart: '2026-12-14',
            goalText: 'Finish the draft',
            scheduleMode: 'own',
            status: 'active',
        },
        points: [{ areaId: 'a', points: 9 }],
        goalTasks: [
            {
                id: 't',
                title: 'Draft',
                notes: null,
                areaId: 'a',
                subCategoryId: null,
                thisWeek: true,
                isGoal: true,
                doneAt: null,
                state: 'pending',
            },
        ],
        rebalances: [],
        weeklyTargetMinutes: 1140,
    };

    it('answers null for a week without a plan', async () => {
        plansDomain.getOne.mockResolvedValue(null);

        expect(await service.getOne('u', '2026-12-14')).toEqual({ data: null });
    });

    it('maps the plan and its goal tasks to the wire shape', async () => {
        plansDomain.create.mockResolvedValue(detail);

        const { data } = await service.create('u', {} as never);

        expect(data).toMatchObject({
            weekStart: '2026-12-14',
            scheduleMode: 'own',
            points: [{ areaId: 'a', points: 9, plannedMinutes: 1140 }],
            goalTasks: [{ id: 't', title: 'Draft', state: 'pending' }],
            rebalances: [],
        });
    });
});
