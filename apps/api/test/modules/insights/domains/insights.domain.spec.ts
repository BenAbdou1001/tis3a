import type { ClockService } from '@common/clock/services/clock.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { ClosesDomain } from '@modules/closes/domains/closes.domain';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { InsightsDomain } from '@modules/insights/domains/insights.domain';
import { InsightsRangeTooLongException } from '@modules/insights/exceptions/insights.range-too-long.exception';
import { InsightsUtil } from '@modules/insights/utils/insights.util';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import type { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('InsightsDomain.getInsights', () => {
    // Thursday 17 December 2026, 11:00 in Algiers (UTC+1); weeks start Monday, so this week is the 14th.
    const clock = { now: () => new Date('2026-12-17T10:00:00.000Z') };
    const usersDomain = { requireLocation: vi.fn(), getOneById: vi.fn() };
    const daysDomain = { daysFor: vi.fn() };
    const plansDomain = {
        getRange: vi.fn(),
        firstWeekStart: vi.fn(),
        getGoalTaskIds: vi.fn(),
    };
    const sessionsDomain = { getList: vi.fn() };
    const habitsDomain = { getRecords: vi.fn() };
    const areasDomain = { getAll: vi.fn() };
    const tasksDomain = { getList: vi.fn() };
    const closesDomain = { getNotes: vi.fn() };
    const reviewsDomain = { getVerdicts: vi.fn() };
    const domain = new InsightsDomain(
        usersDomain as unknown as UsersDomain,
        daysDomain as unknown as DaysDomain,
        plansDomain as unknown as PlansDomain,
        new PlansUtil(),
        sessionsDomain as unknown as SessionsDomain,
        habitsDomain as unknown as HabitsDomain,
        areasDomain as unknown as AreasDomain,
        tasksDomain as unknown as TasksDomain,
        closesDomain as unknown as ClosesDomain,
        reviewsDomain as unknown as ReviewsDomain,
        new InsightsUtil(),
        clock as unknown as ClockService,
    );
    const session = (localDate: string) => ({
        areaId: 'a1',
        localDate,
        startMinute: 480,
        minutes: 60,
    });

    beforeEach(() => {
        vi.resetAllMocks();
        usersDomain.requireLocation.mockResolvedValue({
            timezone: 'Africa/Algiers',
        });
        usersDomain.getOneById.mockResolvedValue({
            settings: { weekStartDow: 0, weeklyTargetMinutes: 1140 },
        });
        daysDomain.daysFor.mockResolvedValue([]);
        plansDomain.getRange.mockResolvedValue([]);
        plansDomain.firstWeekStart.mockResolvedValue('2026-12-14');
        sessionsDomain.getList.mockResolvedValue([]);
        habitsDomain.getRecords.mockResolvedValue({ habits: [], checks: [] });
        areasDomain.getAll.mockResolvedValue([]);
        tasksDomain.getList.mockResolvedValue([]);
        closesDomain.getNotes.mockResolvedValue([]);
        reviewsDomain.getVerdicts.mockResolvedValue([]);
    });

    it('refuses a range longer than 366 days before reading anything', async () => {
        await expect(
            domain.getInsights('u1', '2026-01-01', '2027-01-02'),
        ).rejects.toThrow(InsightsRangeTooLongException);
        expect(sessionsDomain.getList).not.toHaveBeenCalled();
    });

    it('plans days before a rebalance with the old points', async () => {
        // Stored points are the latest: the rebalance on Thursday moved Work 6 → 3 and Study 3 → 6.
        plansDomain.getRange.mockResolvedValue([
            {
                plan: { weekStart: '2026-12-14' },
                points: [
                    { areaId: 'work', points: 3 },
                    { areaId: 'study', points: 6 },
                ],
                rebalances: [
                    {
                        effectiveDate: '2026-12-17',
                        before: { work: 6, study: 3 },
                        after: { work: 3, study: 6 },
                    },
                ],
            },
        ]);

        const source = await domain.getInsights(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );

        // Mon–Wed at 750 / 390 (6 / 3 points of 1140), Thursday at 390 / 750; each day a seventh.
        expect(source.plannedMinutes).toEqual([
            { areaId: 'work', minutes: 377 },
            { areaId: 'study', minutes: 274 },
        ]);
        expect(source.planDates).toEqual([
            '2026-12-14',
            '2026-12-15',
            '2026-12-16',
            '2026-12-17',
        ]);
        expect(plansDomain.getRange).toHaveBeenCalledWith(
            'u1',
            '2026-12-08',
            '2026-12-17',
        );
    });

    it('counts a short week by its own days, and the next plan from its first day', async () => {
        // Joined on Tuesday 15 December, weeks start on Thursday: 2 days, then a full week.
        usersDomain.getOneById.mockResolvedValue({
            settings: {
                weekStartDow: 1,
                weekStartDowNext: 3,
                weekStartNextFrom: '2026-12-17',
                weeklyTargetMinutes: 1140,
            },
        });
        const nine = (areaId: string) => [{ areaId, points: 9 }];
        plansDomain.getRange.mockResolvedValue([
            {
                plan: { weekStart: '2026-12-15' },
                points: nine('work'),
                rebalances: [],
            },
            {
                plan: { weekStart: '2026-12-17' },
                points: nine('study'),
                rebalances: [],
            },
        ]);

        const source = await domain.getInsights(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );

        // 2 days of 19 h are 330 minutes; Thursday 17 (today) is a seventh of 1140.
        expect(source.plannedMinutes).toEqual([
            { areaId: 'work', minutes: 330 },
            { areaId: 'study', minutes: 163 },
        ]);
    });

    it('compares with the previous period when it starts on or after the first plan', async () => {
        plansDomain.firstWeekStart.mockResolvedValue('2026-12-07');
        sessionsDomain.getList.mockResolvedValue([
            session('2026-12-08'),
            session('2026-12-15'),
        ]);

        const source = await domain.getInsights(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );

        expect(sessionsDomain.getList).toHaveBeenCalledWith(
            'u1',
            '2026-12-07',
            '2026-12-17',
        );
        expect(source.sessions).toEqual([session('2026-12-15')]);
        expect(source.previousSessions).toEqual([session('2026-12-08')]);
        expect(daysDomain.daysFor).toHaveBeenCalledWith('u1', ['2026-12-15']);
    });

    it('does not compare when the previous period starts before the first plan', async () => {
        plansDomain.firstWeekStart.mockResolvedValue('2026-12-08');

        const source = await domain.getInsights(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );

        expect(source.previousSessions).toBeNull();
        expect(sessionsDomain.getList).toHaveBeenCalledWith(
            'u1',
            '2026-12-14',
            '2026-12-17',
        );
    });

    it('does not compare without any plan', async () => {
        plansDomain.firstWeekStart.mockResolvedValue(null);

        const source = await domain.getInsights(
            'u1',
            '2026-12-14',
            '2026-12-20',
        );

        expect(source.previousSessions).toBeNull();
    });

    describe('goals', () => {
        const plan = (id: string, weekStart: string) => ({
            plan: { id, weekStart, goalText: `Goal ${id}` },
            points: [],
            rebalances: [],
        });
        const goals = async () =>
            (await domain.getInsights('u1', '2026-11-18', '2026-12-17')).goals;

        beforeEach(() => {
            // Oldest first, as the repository returns them; p5 is this week, not reviewed yet.
            plansDomain.getRange.mockResolvedValue([
                plan('p1', '2026-11-16'),
                plan('p2', '2026-11-23'),
                plan('p3', '2026-11-30'),
                plan('p4', '2026-12-07'),
                plan('p5', '2026-12-14'),
            ]);
            plansDomain.getGoalTaskIds.mockResolvedValue(['t1']);
        });

        it('puts the latest achieved goal first with its tasks, then the other reviewed weeks, newest first', async () => {
            reviewsDomain.getVerdicts.mockResolvedValue([
                { planId: 'p1', verdict: 'achieved' },
                { planId: 'p2', verdict: 'not' },
                { planId: 'p3', verdict: 'achieved' },
                { planId: 'p4', verdict: 'partly' },
            ]);

            expect(await goals()).toEqual([
                {
                    weekStart: '2026-11-30',
                    weekEnd: '2026-12-06',
                    goalText: 'Goal p3',
                    verdict: 'achieved',
                    taskIds: ['t1'],
                },
                expect.objectContaining({ goalText: 'Goal p4', taskIds: [] }),
                expect.objectContaining({ goalText: 'Goal p2' }),
                expect.objectContaining({ goalText: 'Goal p1' }),
            ]);
            expect(plansDomain.getGoalTaskIds).toHaveBeenCalledWith(
                'u1',
                '2026-11-30',
            );
        });

        it('is empty without an achieved goal', async () => {
            reviewsDomain.getVerdicts.mockResolvedValue([
                { planId: 'p4', verdict: 'partly' },
            ]);

            expect(await goals()).toEqual([]);
        });
    });
});
