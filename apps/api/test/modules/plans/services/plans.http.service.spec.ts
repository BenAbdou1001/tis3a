import { DaysUtil } from '@modules/days/utils/days.util';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansHttpService } from '@modules/plans/services/plans.http.service';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('PlansHttpService', () => {
    const plansDomain = {
        getOne: vi.fn(),
        create: vi.fn(),
        rebalance: vi.fn(),
        getSchedule: vi.fn(),
    };
    const service = new PlansHttpService(
        plansDomain as unknown as PlansDomain,
        new PlansUtil(),
        new TasksUtil(),
        new DaysUtil(),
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

    it('maps the rebalanced plan with its history', async () => {
        plansDomain.rebalance.mockResolvedValue({
            ...detail,
            rebalances: [
                {
                    effectiveDate: '2026-12-16',
                    appliedAt: new Date('2026-12-16T10:00:00.000Z'),
                    before: { a: 4, b: 5 },
                    after: { a: 9, b: 0 },
                },
            ],
        });
        const body = { points: [{ areaId: 'a', points: 9 }] };

        const { data } = await service.rebalance('u', '2026-12-14', body);

        expect(plansDomain.rebalance).toHaveBeenCalledWith(
            'u',
            '2026-12-14',
            body,
        );
        expect(data.rebalances).toEqual([
            {
                effectiveDate: '2026-12-16',
                appliedAt: '2026-12-16T10:00:00.000Z',
                before: { a: 4, b: 5 },
                after: { a: 9, b: 0 },
            },
        ]);
    });

    const times = {
        fajr: 239,
        dhuhr: 770,
        asr: 1001,
        maghrib: 1210,
        isha: 1300,
    };

    it('maps each day of the schedule to HH:MM blocks with their area', async () => {
        plansDomain.getSchedule.mockResolvedValue({
            plan: { weekStart: '2026-12-14', scheduleMode: 'arrange' },
            days: [
                {
                    day: {
                        date: '2026-12-14',
                        timezone: 'Africa/Algiers',
                        times: {
                            minutes: times,
                            instants: Object.fromEntries(
                                Object.keys(times).map(p => [p, new Date(0)]),
                            ),
                            adjusted: false,
                        },
                        blocks: [
                            {
                                name: 'after_fajr',
                                startMinute: 269,
                                endMinute: 710,
                                durationMinutes: 441,
                                type: 'focus',
                                exists: true,
                            },
                        ],
                    },
                    owners: new Map([
                        ['after_fajr', { areaId: 'a', minutes: 90 }],
                    ]),
                },
            ],
            minutesLeft: null,
        });
        const { data } = await service.getSchedule('u', '2026-12-14');

        expect(data.days).toEqual([
            {
                date: '2026-12-14',
                blocks: [
                    {
                        name: 'after_fajr',
                        start: '04:29',
                        end: '11:50',
                        areaId: 'a',
                        plannedMinutes: 90,
                    },
                ],
            },
        ]);
    });
});
