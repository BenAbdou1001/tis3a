import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import { DaysUtil } from '@modules/days/utils/days.util';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import type { WeeksDomain } from '@modules/weeks/domains/weeks.domain';
import { WeeksHttpService } from '@modules/weeks/services/weeks.http.service';
import { WeeksUtil } from '@modules/weeks/utils/weeks.util';

describe('WeeksHttpService', () => {
    const domain = { getWeek: vi.fn(), getRecap: vi.fn(), share: vi.fn() };
    const service = new WeeksHttpService(
        domain as unknown as WeeksDomain,
        new WeeksUtil(),
        new DaysUtil(),
        new DaypartsUtil(),
        new PlansUtil(),
        new SessionsUtil(),
        new TasksUtil(),
        new ClosesUtil(),
    );
    const instant = new Date('2026-12-16T11:00:00.000Z');
    const areaId = '00000000-0000-4000-8000-0000000000a1';
    const task = {
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Write the intro',
        notes: null,
        areaId,
        subCategoryId: null,
        thisWeek: true,
        isGoal: true,
        doneAt: null,
        createdAt: instant,
        state: 'pending',
    };
    const day = (date: string) => ({
        date,
        timezone: 'Africa/Algiers',
        times: {
            instants: Object.fromEntries(
                ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(p => [
                    p,
                    instant,
                ]),
            ),
            minutes: {
                fajr: 380,
                dhuhr: 750,
                asr: 900,
                maghrib: 1040,
                isha: 1120,
            },
            adjusted: false,
        },
        blocks: [
            {
                name: 'after_dhuhr',
                startMinute: 780,
                endMinute: 870,
                type: 'focus',
                exists: true,
            },
        ],
    });

    it('maps the plan with its goal tasks, the prayers and sessions per day and the area tasks', async () => {
        domain.getWeek.mockResolvedValue({
            weekStart: '2026-12-14',
            today: '2026-12-16',
            isCurrent: true,
            isPast: false,
            weeklyTargetMinutes: 1140,
            plan: {
                plan: {
                    weekStart: '2026-12-14',
                    goalText: 'Ship the first version',
                    scheduleMode: 'arrange',
                    status: 'active',
                },
                points: [{ areaId, points: 9 }],
                goalTasks: [task],
                rebalances: [],
                weeklyTargetMinutes: 1140,
            },
            plannedMinutes: [{ areaId, minutes: 1140 }],
            sessions: [
                {
                    id: 's1',
                    areaId,
                    areaName: 'Work',
                    subCategoryId: null,
                    subCategoryName: null,
                    taskId: null,
                    taskTitle: null,
                    localDate: '2026-12-15',
                    startMinute: 480,
                    minutes: 60,
                    startedAt: instant,
                    block: 'after_fajr',
                    source: 'manual',
                },
            ],
            days: ['2026-12-14', '2026-12-15'].map(day),
            owners: new Map([
                [
                    '2026-12-14',
                    new Map([['after_dhuhr', { areaId, minutes: 90 }]]),
                ],
            ]),
            divisions: [
                {
                    localDate: '2026-12-15',
                    block: 'after_dhuhr',
                    startMinute: 780,
                    parts: [{ areaId: null, minutes: 30 }],
                },
            ],
            tasks: [task],
        });

        const { data } = await service.get('u1', '2026-12-14');

        expect(domain.getWeek).toHaveBeenCalledWith('u1', '2026-12-14');
        expect(data.plan).toMatchObject({
            goalText: 'Ship the first version',
            goalTasks: [expect.objectContaining({ id: task.id })],
            points: [{ areaId, points: 9, plannedMinutes: 1140 }],
        });
        expect(data.days[0].prayers).toHaveLength(5);
        expect(data.days[0].blocks).toMatchObject([
            { areaId, plannedMinutes: 90, division: null },
        ]);
        expect(data.days[1].blocks).toMatchObject([
            {
                areaId: null,
                division: {
                    start: '13:00',
                    parts: [{ areaId: null, minutes: 30 }],
                },
            },
        ]);
        expect(data.days[1].sessions).toEqual([
            expect.objectContaining({ id: 's1', date: '2026-12-15' }),
        ]);
        expect(data.areas).toEqual([
            expect.objectContaining({
                areaId,
                loggedMinutes: 60,
                expanded: true,
                tasks: [
                    expect.objectContaining({
                        id: task.id,
                        state: 'pending',
                    }),
                ],
            }),
        ]);
    });

    it('maps the recap with the area tasks mapped by the tasks util', async () => {
        domain.getRecap.mockResolvedValue({
            weekStart: '2026-12-14',
            plan: {
                plan: { goalText: 'Ship the first version' },
                points: [{ areaId, points: 9 }],
                goalTasks: [task],
            },
            plannedMinutes: [{ areaId, minutes: 1140 }],
            days: [{ date: '2026-12-14' }],
            sessions: [{ areaId, localDate: '2026-12-14', minutes: 60 }],
            notes: new Map(),
            best: { prayer: 'fajr', minutes: 60 },
            habit: null,
            tasks: [task],
        });

        const { data } = await service.getRecap('u1', '2026-12-14');

        expect(domain.getRecap).toHaveBeenCalledWith('u1', '2026-12-14');
        expect(data).toEqual({
            weekStart: '2026-12-14',
            goal: {
                goalText: 'Ship the first version',
                doneCount: 0,
                totalCount: 1,
            },
            areas: [
                {
                    areaId,
                    points: 9,
                    plannedMinutes: 1140,
                    loggedMinutes: 60,
                },
            ],
            days: [
                {
                    date: '2026-12-14',
                    note: null,
                    areas: [{ areaId, minutes: 60 }],
                },
            ],
            best: { prayer: 'fajr', minutes: 60 },
            habit: null,
            carryOver: [
                {
                    areaId,
                    tasks: [
                        expect.objectContaining({
                            id: task.id,
                            state: 'pending',
                        }),
                    ],
                },
            ],
        });
    });

    it('maps the share image of the week', async () => {
        domain.share.mockResolvedValue({
            status: 'ready',
            url: 'http://api.test/v1/share/x.png',
            expiresAt: instant,
        });

        expect(
            await service.share('u1', '2026-12-14', { format: 'story' }),
        ).toEqual({
            data: {
                status: 'ready',
                url: 'http://api.test/v1/share/x.png',
                expiresAt: instant.toISOString(),
            },
        });
        expect(domain.share).toHaveBeenCalledWith('u1', '2026-12-14', 'story');
    });
});
