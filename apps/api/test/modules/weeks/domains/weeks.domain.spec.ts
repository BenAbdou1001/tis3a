import type { CacheService } from '@common/cache/services/cache.service';
import type { ClockService } from '@common/clock/services/clock.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import type { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';
import { WeeksDomain } from '@modules/weeks/domains/weeks.domain';

describe('WeeksDomain.getWeek', () => {
    // Wednesday 16 December 2026, 13:10 in Algiers (UTC+1); weeks start Monday, so this week is the 14th.
    const clock = { now: () => new Date('2026-12-16T12:10:00.000Z') };
    const usersDomain = { requireLocation: vi.fn(), getOneById: vi.fn() };
    const daysDomain = { rangeFor: vi.fn() };
    const plansDomain = { getOne: vi.fn(), getSchedule: vi.fn() };
    const daypartsDomain = { getByRange: vi.fn() };
    const cache = { readScope: (run: () => unknown) => run() };
    const sessionsDomain = { getList: vi.fn() };
    const tasksDomain = { getList: vi.fn() };
    const domain = new WeeksDomain(
        usersDomain as unknown as UsersDomain,
        daysDomain as unknown as DaysDomain,
        plansDomain as unknown as PlansDomain,
        new PlansUtil(),
        daypartsDomain as unknown as DaypartsDomain,
        sessionsDomain as unknown as SessionsDomain,
        tasksDomain as unknown as TasksDomain,
        new PrayerService(),
        clock as unknown as ClockService,
        cache as unknown as CacheService,
    );
    const plan = {
        plan: { id: 'p1' },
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
        usersDomain.requireLocation.mockResolvedValue({
            timezone: 'Africa/Algiers',
        });
        usersDomain.getOneById.mockResolvedValue({
            settings: { weekStartDow: 0, weeklyTargetMinutes: 1140 },
        });
        daysDomain.rangeFor.mockImplementation(
            async (_u: string, from: string) =>
                [0, 1, 2, 3, 4, 5, 6].map(i => ({
                    date: new PlansUtil().addDays(from, i),
                })),
        );
        plansDomain.getOne.mockResolvedValue(null);
        plansDomain.getSchedule.mockResolvedValue({ days: [] });
        daypartsDomain.getByRange.mockResolvedValue([]);
        sessionsDomain.getList.mockResolvedValue([]);
        tasksDomain.getList.mockResolvedValue([]);
    });

    it('reads the current week: its plan, planned minutes, sessions, days and the tasks open or done in the week', async () => {
        plansDomain.getOne.mockResolvedValue(plan);

        const week = await domain.getWeek('u1', '2026-12-14');

        expect(week).toMatchObject({
            weekStart: '2026-12-14',
            today: '2026-12-16',
            isCurrent: true,
            isPast: false,
            weeklyTargetMinutes: 1140,
            plannedMinutes: [
                { areaId: 'a1', minutes: 750 },
                { areaId: 'a2', minutes: 390 },
            ],
        });
        expect(week.days).toHaveLength(7);
        expect(sessionsDomain.getList).toHaveBeenCalledWith(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );
        expect(daysDomain.rangeFor).toHaveBeenCalledWith(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );
        // Local midnights in Algiers (UTC+1).
        expect(tasksDomain.getList).toHaveBeenCalledWith('u1', {
            openOrDoneBetween: [
                new Date('2026-12-13T23:00:00.000Z'),
                new Date('2026-12-20T23:00:00.000Z'),
            ],
        });
    });

    it('reads the area of each block by day and the blocks the user divided', async () => {
        const owners = new Map([['after_fajr', 'a1']]);
        const divisions = [{ localDate: '2026-12-17', block: 'after_dhuhr' }];
        plansDomain.getOne.mockResolvedValue(plan);
        plansDomain.getSchedule.mockResolvedValue({
            days: [{ day: { date: '2026-12-15' }, owners }],
        });
        daypartsDomain.getByRange.mockResolvedValue(divisions);

        const week = await domain.getWeek('u1', '2026-12-14');

        expect(week.owners).toEqual(new Map([['2026-12-15', owners]]));
        expect(week.divisions).toBe(divisions);
        expect(daypartsDomain.getByRange).toHaveBeenCalledWith(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );
    });

    it('adds the tasks marked goal since the plan was made, to this week only', async () => {
        const linked = { id: 't1', isGoal: true };
        const marked = { id: 't2', isGoal: true };
        plansDomain.getOne.mockResolvedValue({ ...plan, goalTasks: [linked] });
        tasksDomain.getList.mockResolvedValue([
            linked,
            marked,
            { id: 't3', isGoal: false },
        ]);

        const goalIds = async (weekStart: string) =>
            (await domain.getWeek('u1', weekStart)).plan?.goalTasks.map(
                task => task.id,
            );

        expect(await goalIds('2026-12-14')).toEqual(['t1', 't2']);
        expect(await goalIds('2026-12-07')).toEqual(['t1']);
    });

    it('reads a past week as past, however old', async () => {
        const week = await domain.getWeek('u1', '2025-06-02');

        expect(week).toMatchObject({ isCurrent: false, isPast: true });
    });

    it('reads next week without a plan as plan null, with no planned minutes', async () => {
        const week = await domain.getWeek('u1', '2026-12-21');

        expect(week).toMatchObject({
            isCurrent: false,
            isPast: false,
            plan: null,
            plannedMinutes: [],
            owners: new Map(),
        });
        expect(plansDomain.getSchedule).not.toHaveBeenCalled();
    });

    it.each([
        ['2026-12-15', 'not on the week-start day'],
        ['2026-12-28', 'after next week'],
    ])('refuses %s (%s) with plans.weekInvalid', async weekStart => {
        await expect(domain.getWeek('u1', weekStart)).rejects.toThrow(
            PlansWeekInvalidException,
        );
        expect(plansDomain.getOne).not.toHaveBeenCalled();
    });

    it('follows the user week-start day (Saturday)', async () => {
        usersDomain.getOneById.mockResolvedValue({
            settings: { weekStartDow: 5, weeklyTargetMinutes: 1140 },
        });

        expect(await domain.getWeek('u1', '2026-12-12')).toMatchObject({
            isCurrent: true,
        });
        await expect(domain.getWeek('u1', '2026-12-14')).rejects.toThrow(
            PlansWeekInvalidException,
        );
    });

    it('reads the short week before a week-start change with its share of the target (A1.8 FR-04)', async () => {
        usersDomain.getOneById.mockResolvedValue({
            settings: {
                weekStartDow: 0,
                weekStartDowNext: 5,
                weekStartNextFrom: '2026-12-26',
                weeklyTargetMinutes: 1140,
            },
        });

        const week = await domain.getWeek('u1', '2026-12-21');

        expect(week).toMatchObject({ isCurrent: false, isPast: false });
        // Monday to Friday: 5 of 7 days.
        expect(week.weeklyTargetMinutes).toBe(814);
        expect(sessionsDomain.getList).toHaveBeenCalledWith(
            'u1',
            '2026-12-21',
            '2026-12-25',
        );
        expect(await domain.getWeek('u1', '2026-12-26')).toMatchObject({
            weekStart: '2026-12-26',
        });
        await expect(domain.getWeek('u1', '2027-01-02')).rejects.toThrow(
            PlansWeekInvalidException,
        );
    });

    it('reads the recap of a planned week', async () => {
        plansDomain.getOne.mockResolvedValue(plan);

        expect(await domain.getRecap('u1', '2026-12-14')).toMatchObject({
            weekStart: '2026-12-14',
            plan,
        });
    });

    it('refuses the recap of a week without a plan with plans.notFound', async () => {
        await expect(domain.getRecap('u1', '2026-12-14')).rejects.toThrow(
            PlansNotFoundException,
        );
    });
});
