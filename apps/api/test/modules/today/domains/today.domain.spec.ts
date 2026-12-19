import { BLOCKS } from '@tis3a/contracts';
import { CacheService } from '@common/cache/services/cache.service';
import type { ClockService } from '@common/clock/services/clock.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { HabitsDomain } from '@modules/habits/domains/habits.domain';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import { TodayDomain } from '@modules/today/domains/today.domain';
import { TodayUtil } from '@modules/today/utils/today.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('TodayDomain', () => {
    // Wednesday 16 December 2026 in Algiers (UTC+1); the week starts Monday the 14th.
    let now = new Date('2026-12-16T12:10:00.000Z'); // 13:10 local, inside after_dhuhr
    const clock = { now: () => now };
    const minutes = {
        fajr: 380,
        dhuhr: 750,
        asr: 900,
        maghrib: 1040,
        isha: 1120,
    };
    const types = Object.fromEntries(
        BLOCKS.map(name => [name, name === 'after_isha' ? 'rest' : 'focus']),
    ) as Parameters<typeof blocksForDay>[1];
    const day = (date: string) => ({
        date,
        timezone: 'Africa/Algiers',
        times: { minutes, instants: {}, adjusted: false },
        blocks: blocksForDay(minutes, types),
    });
    const usersDomain = { requireLocation: vi.fn(), getOneById: vi.fn() };
    const daysDomain = { dayFor: vi.fn() };
    const plansDomain = { getOne: vi.fn(), getSchedule: vi.fn() };
    const sessionsDomain = { getList: vi.fn(), getTimer: vi.fn() };
    const tasksDomain = { getList: vi.fn() };
    const habitsDomain = {
        getRecords: vi.fn(async () => ({ habits: [], checks: [] })),
        listAt: vi.fn((): unknown[] => []),
    };
    const cache = new CacheService(clock as unknown as ClockService);
    const domain = new TodayDomain(
        new TodayUtil(),
        usersDomain as unknown as UsersDomain,
        daysDomain as unknown as DaysDomain,
        plansDomain as unknown as PlansDomain,
        new PlansUtil(),
        sessionsDomain as unknown as SessionsDomain,
        tasksDomain as unknown as TasksDomain,
        new TasksUtil(),
        habitsDomain as unknown as HabitsDomain,
        new PrayerService(),
        clock as unknown as ClockService,
        cache,
    );
    const plan = {
        plan: { id: 'p1', goalText: 'Ship it', scheduleMode: 'arrange' },
        points: [
            { areaId: 'a1', points: 6 },
            { areaId: 'a2', points: 3 },
        ],
        goalTasks: [],
        rebalances: [],
        weeklyTargetMinutes: 1140,
    };

    beforeEach(() => {
        vi.resetAllMocks();
        cache.clearUser('u1');
        now = new Date('2026-12-16T12:10:00.000Z');
        usersDomain.requireLocation.mockResolvedValue({
            timezone: 'Africa/Algiers',
        });
        usersDomain.getOneById.mockResolvedValue({
            settings: { weekStartDow: 0, weeklyTargetMinutes: 1140 },
        });
        daysDomain.dayFor.mockImplementation(async (_u, date: string) =>
            day(date),
        );
        plansDomain.getOne.mockResolvedValue(plan);
        plansDomain.getSchedule.mockResolvedValue({
            plan: plan.plan,
            days: [
                {
                    day: day('2026-12-16'),
                    owners: new Map([['after_dhuhr', 'a1']]),
                },
            ],
            minutesLeft: null,
        });
        sessionsDomain.getList.mockResolvedValue([
            { areaId: 'a1', minutes: 60, localDate: '2026-12-14' },
            { areaId: 'a1', minutes: 30, localDate: '2026-12-16' },
        ]);
        sessionsDomain.getTimer.mockResolvedValue(null);
        tasksDomain.getList.mockResolvedValue([]);
    });

    it('reads the week of the user and recommends the area of the block holding now', async () => {
        const today = await domain.getToday('u1');

        expect(plansDomain.getOne).toHaveBeenCalledWith('u1', '2026-12-14');
        expect(sessionsDomain.getList).toHaveBeenCalledWith(
            'u1',
            '2026-12-14',
            '2026-12-16',
        );
        expect(tasksDomain.getList).toHaveBeenCalledWith('u1', {
            open: true,
        });
        expect(today.now).toMatchObject({
            kind: 'block',
            block: { name: 'after_dhuhr' },
        });
        expect(today.sessionsToday).toHaveLength(1);
        expect(today.recommendation).toEqual({
            mode: 'arrange',
            areaId: 'a1',
            task: null,
            reason: { areaId: 'a1', points: 6 },
        });
    });

    it('picks as now.habit the undone habit in its window that ends first', async () => {
        const habit = (id: string, status: string, endMinute: number) => ({
            id,
            status,
            window: { endMinute },
        });
        habitsDomain.listAt.mockReturnValueOnce([
            habit('late-end', 'now', 900),
            habit('done', 'done', 800),
            habit('early-end', 'now', 850),
        ]);

        const today = await domain.getToday('u1');

        expect(today.nowHabit?.id).toBe('early-end');
        expect(today.habits).toHaveLength(3);
    });

    it('answers from the cache within 30 s and moves the clock-dependent parts', async () => {
        await domain.getToday('u1');
        now = new Date('2026-12-16T12:10:25.000Z');

        const today = await domain.getToday('u1');

        expect(plansDomain.getOne).toHaveBeenCalledTimes(1);
        expect(today.at).toBe(now);
    });

    it('reads again once the user wrote (cache cleared) or 30 s passed', async () => {
        await domain.getToday('u1');
        cache.clearUser('u1');
        await domain.getToday('u1');
        now = new Date('2026-12-16T12:11:00.000Z');
        await domain.getToday('u1');

        expect(plansDomain.getOne).toHaveBeenCalledTimes(3);
    });

    it('does not cache a snapshot read while a write of the user landed', async () => {
        plansDomain.getOne.mockImplementationOnce(async () => {
            cache.clearUser('u1'); // the write ends while Today still loads
            return plan;
        });
        await domain.getToday('u1');
        await domain.getToday('u1');

        expect(plansDomain.getOne).toHaveBeenCalledTimes(2);
    });

    it('builds the new day after local midnight even inside the 30 s', async () => {
        now = new Date('2026-12-16T22:59:50.000Z'); // 23:59:50 local
        await domain.getToday('u1');
        now = new Date('2026-12-16T23:00:05.000Z'); // 00:00:05 on the 17th

        const today = await domain.getToday('u1');

        expect(today.day.date).toBe('2026-12-17');
    });

    it('gives plan null and no recommendation without a plan this week', async () => {
        plansDomain.getOne.mockResolvedValue(null);

        const today = await domain.getToday('u1');

        expect(plansDomain.getSchedule).not.toHaveBeenCalled();
        expect(daysDomain.dayFor).toHaveBeenCalledWith('u1', '2026-12-16');
        expect(today.plan).toBeNull();
        expect(today.schedule).toBeNull();
        expect(today.recommendation).toBeNull();
    });

    it('recommends nothing in a prayer gap', async () => {
        now = new Date('2026-12-16T11:40:00.000Z'); // 12:40 local, 10 min after Dhuhr

        const today = await domain.getToday('u1');

        expect(today.now.kind).toBe('prayer');
        expect(today.recommendation).toBeNull();
    });
});
