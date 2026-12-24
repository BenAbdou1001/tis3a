import type { Block } from '@tis3a/contracts';
import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import type {
    IToday,
    ITodaySchedule,
} from '@modules/today/interfaces/today.interface';
import { TodayUtil } from '@modules/today/utils/today.util';

describe('TodayUtil', () => {
    const util = new TodayUtil();
    const tasksUtil = new TasksUtil();
    const pick = (tasks: ITasksWithState[]) => (areaId: string) =>
        tasksUtil.nextTask(areaId, tasks);
    const block = (
        name: Block,
        type: 'focus' | 'rest' = 'focus',
    ): IPrayerBlock => ({
        name,
        startMinute: 780,
        endMinute: 870,
        durationMinutes: 90,
        type,
        exists: true,
    });
    const task = (
        id: string,
        over: Partial<ITasksWithState> = {},
    ): ITasksWithState =>
        ({
            id,
            areaId: 'a1',
            title: id,
            isGoal: false,
            thisWeek: true,
            doneAt: null,
            createdAt: new Date('2026-12-01T00:00:00Z'),
            state: 'pending',
            ...over,
        }) as ITasksWithState;
    const session = (
        areaId: string,
        minutes: number,
        localDate = '2026-12-16',
    ): ISessionsDetail => ({ areaId, minutes, localDate }) as ISessionsDetail;
    const arrange: ITodaySchedule = {
        mode: 'arrange',
        owners: new Map([['after_dhuhr', 'a1']]),
        plannedMinutes: [],
    };
    const points = [
        { areaId: 'a1', points: 5 },
        { areaId: 'a2', points: 3 },
        { areaId: 'a3', points: 1 },
        { areaId: 'a4', points: 0 },
    ];

    describe('recommend', () => {
        it('gives the block its area and a goal task before an older non-goal task', () => {
            const older = task('older', {
                createdAt: new Date('2026-11-01T00:00:00Z'),
            });
            const goal = task('goal', { isGoal: true });

            expect(
                util.recommend(
                    block('after_dhuhr'),
                    arrange,
                    pick([older, goal]),
                    points,
                    new Map(),
                ),
            ).toEqual({
                mode: 'arrange',
                areaId: 'a1',
                task: goal,
                reason: { areaId: 'a1', points: 5 },
            });
        });

        it('takes the oldest open thisWeek task of the area, never a done one or another area', () => {
            const tasks = [
                task('done', {
                    doneAt: new Date(),
                    createdAt: new Date('2026-10-01T00:00:00Z'),
                }),
                task('other-area', {
                    areaId: 'a2',
                    createdAt: new Date('2026-10-01T00:00:00Z'),
                }),
                task('not-this-week', {
                    thisWeek: false,
                    createdAt: new Date('2026-10-01T00:00:00Z'),
                }),
                task('newer', { createdAt: new Date('2026-12-10T00:00:00Z') }),
                task('oldest', { createdAt: new Date('2026-11-01T00:00:00Z') }),
            ];

            const result = util.recommend(
                block('after_dhuhr'),
                arrange,
                pick(tasks),
                points,
                new Map(),
            );

            expect(result).toMatchObject({ task: { id: 'oldest' } });
        });

        it('recommends the area with no task when it has no open task', () => {
            expect(
                util.recommend(
                    block('after_dhuhr'),
                    arrange,
                    pick([]),
                    points,
                    new Map(),
                ),
            ).toMatchObject({ mode: 'arrange', areaId: 'a1', task: null });
        });

        it('returns null in a rest block, in a gap and for a block without an area', () => {
            expect(
                util.recommend(
                    block('after_dhuhr', 'rest'),
                    arrange,
                    pick([]),
                    points,
                    new Map(),
                ),
            ).toBeNull();
            expect(
                util.recommend(null, arrange, pick([]), points, new Map()),
            ).toBeNull();
            expect(
                util.recommend(
                    block('before_asr'),
                    arrange,
                    pick([]),
                    points,
                    new Map(),
                ),
            ).toBeNull();
        });

        it('orders own-mode areas with points by minutes left, done minutes subtracted, never below 0', () => {
            const own: ITodaySchedule = {
                mode: 'own',
                owners: new Map(),
                plannedMinutes: [
                    { areaId: 'a1', minutes: 630 },
                    { areaId: 'a2', minutes: 390 },
                    { areaId: 'a3', minutes: 120 },
                    { areaId: 'a4', minutes: 0 },
                ],
            };

            expect(
                util.recommend(
                    block('after_dhuhr'),
                    own,
                    pick([task('t')]),
                    points,
                    new Map([
                        ['a1', 600],
                        ['a3', 200],
                    ]),
                ),
            ).toEqual({
                mode: 'own',
                areas: [
                    { areaId: 'a2', points: 3, minutesLeft: 390 },
                    { areaId: 'a1', points: 5, minutesLeft: 30 },
                    { areaId: 'a3', points: 1, minutesLeft: 0 },
                ],
            });
        });
    });

    it('sums logged minutes per area', () => {
        expect(
            util.minutesByArea([
                session('a1', 30),
                session('a2', 15),
                session('a1', 45),
            ]),
        ).toEqual(
            new Map([
                ['a1', 75],
                ['a2', 15],
            ]),
        );
    });

    describe('mapDto', () => {
        const day = {
            date: '2026-12-16',
            timezone: 'Africa/Algiers',
            prayers: [],
            blocks: [
                {
                    name: 'after_dhuhr' as const,
                    start: '13:00',
                    end: '14:30',
                    durationMinutes: 90,
                    type: 'focus' as const,
                    exists: true,
                },
                {
                    name: 'after_isha' as const,
                    start: '19:20',
                    end: '24:00',
                    durationMinutes: 280,
                    type: 'rest' as const,
                    exists: true,
                },
            ],
            adjusted: false,
        };
        const today = {
            at: new Date('2026-12-16T12:10:00.000Z'),
            day: { date: '2026-12-16' },
            weeklyTargetMinutes: 1140,
            now: {
                kind: 'block',
                block: block('after_dhuhr'),
                nextPrayer: { prayer: 'asr', minute: 900 },
                minutesToNextPrayer: 50,
            },
            schedule: arrange,
            plan: {
                plan: { goalText: 'Ship the first version' },
            },
            weekSessions: [
                session('a1', 60, '2026-12-14'),
                session('a1', 30),
                session('a2', 45),
            ],
            sessionsToday: [session('a1', 30), session('a2', 45)],
            recommendation: {
                mode: 'arrange',
                areaId: 'a1',
                task: task('g2'),
                reason: { areaId: 'a1', points: 5 },
            },
        } as unknown as IToday;

        it('maps the plan figures, the blocks with their area and where now falls', () => {
            const dto = util.mapDto(today, {
                day,
                divisions: [
                    {
                        block: 'after_dhuhr',
                        start: '13:00',
                        parts: [{ areaId: null, minutes: 30 }],
                    },
                ],
                timer: null,
                sessionsToday: [],
                task: null,
                habits: [],
                nowHabit: null,
            });

            expect(dto).toMatchObject({
                date: '2026-12-16',
                serverNow: '2026-12-16T12:10:00.000Z',
                now: {
                    kind: 'block',
                    block: 'after_dhuhr',
                    prayer: null,
                    nextPrayer: 'asr',
                    minutesToNextPrayer: 50,
                },
                plan: {
                    goalText: 'Ship the first version',
                    weekMinutes: 135,
                    targetMinutes: 1140,
                    todayMinutes: 75,
                    todayByArea: [
                        { areaId: 'a2', minutes: 45 },
                        { areaId: 'a1', minutes: 30 },
                    ],
                },
                recommendation: {
                    mode: 'arrange',
                    areaId: 'a1',
                    task: null,
                },
            });
            expect(dto.blocks.map(b => b.areaId)).toEqual(['a1', null]);
            expect(dto.blocks.map(b => b.division)).toEqual([
                { start: '13:00', parts: [{ areaId: null, minutes: 30 }] },
                null,
            ]);
        });

        it('maps no plan to plan null and every block to no area', () => {
            const dto = util.mapDto(
                {
                    ...today,
                    plan: null,
                    schedule: null,
                    recommendation: null,
                    now: {
                        kind: 'prayer',
                        prayer: 'dhuhr',
                        nextBlock: null,
                        nextPrayer: null,
                        minutesToNextPrayer: null,
                    },
                },
                {
                    day,
                    divisions: [],
                    timer: null,
                    sessionsToday: [],
                    task: null,
                    habits: [],
                    nowHabit: null,
                },
            );

            expect(dto.plan).toBeNull();
            expect(dto.recommendation).toBeNull();
            expect(dto.now).toEqual({
                kind: 'prayer',
                block: null,
                prayer: 'dhuhr',
                nextPrayer: null,
                minutesToNextPrayer: null,
                habit: null,
            });
            expect(dto.blocks.map(b => b.areaId)).toEqual([null, null]);
        });
    });
});
