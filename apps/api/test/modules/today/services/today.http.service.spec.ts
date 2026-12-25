import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import { DaysUtil } from '@modules/days/utils/days.util';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import type { TodayDomain } from '@modules/today/domains/today.domain';
import { TodayHttpService } from '@modules/today/services/today.http.service';
import { TodayUtil } from '@modules/today/utils/today.util';

describe('TodayHttpService', () => {
    const domain = { getToday: vi.fn() };
    const service = new TodayHttpService(
        domain as unknown as TodayDomain,
        new TodayUtil(),
        new DaysUtil(),
        new DaypartsUtil(),
        new SessionsUtil(),
        new TasksUtil(),
        new HabitsUtil(),
    );
    const at = new Date('2026-12-16T12:10:00.000Z');
    const instant = new Date('2026-12-16T11:00:00.000Z');
    const block: IPrayerBlock = {
        name: 'after_dhuhr',
        startMinute: 780,
        endMinute: 870,
        durationMinutes: 90,
        type: 'focus',
        exists: true,
    };
    const task = {
        id: '00000000-0000-4000-8000-000000000001',
        title: 'Write the intro',
        notes: null,
        areaId: '00000000-0000-4000-8000-0000000000a1',
        subCategoryId: null,
        thisWeek: true,
        isGoal: true,
        doneAt: null,
        createdAt: instant,
        state: 'pending',
    };

    it('maps the day, the timer with the server clock, the sessions and the recommended task', async () => {
        domain.getToday.mockResolvedValue({
            at,
            timezone: 'Africa/Algiers',
            weeklyTargetMinutes: 1140,
            day: {
                date: '2026-12-16',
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
                blocks: [block],
            },
            plan: null,
            schedule: {
                mode: 'arrange',
                owners: new Map([
                    ['after_dhuhr', { areaId: task.areaId, minutes: 90 }],
                ]),
                plannedMinutes: [],
            },
            divisions: [],
            points: [],
            weekSessions: [],
            sessionsToday: [],
            openTasks: [task],
            timer: {
                userId: 'u1',
                areaId: task.areaId,
                subCategoryId: null,
                taskId: null,
                block: 'after_dhuhr',
                startedAt: instant,
                targetMinutes: null,
                pausedAt: null,
                pausedSeconds: 0,
                oneOff: false,
            },
            now: {
                kind: 'block',
                block,
                nextPrayer: { prayer: 'asr', minute: 900 },
                minutesToNextPrayer: 50,
            },
            recommendation: {
                mode: 'arrange',
                areaId: task.areaId,
                task,
                reason: { areaId: task.areaId, points: 6 },
            },
            habits: [],
            nowHabit: null,
        });

        const { data } = await service.get('u1');

        expect(domain.getToday).toHaveBeenCalledWith('u1');
        expect(data.prayers).toHaveLength(5);
        expect(data.blocks).toEqual([
            expect.objectContaining({
                name: 'after_dhuhr',
                start: '13:00',
                areaId: task.areaId,
            }),
        ]);
        expect(data.timer).toMatchObject({
            startedAt: instant.toISOString(),
            serverNow: at.toISOString(),
        });
        expect(data.recommendation).toEqual({
            mode: 'arrange',
            areaId: task.areaId,
            task: expect.objectContaining({ id: task.id, isGoal: true }),
            reason: { areaId: task.areaId, points: 6 },
        });
    });
});
