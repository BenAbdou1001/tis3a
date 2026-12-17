import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('TasksUtil', () => {
    const util = new TasksUtil();
    const doneAt = new Date('2026-12-14T08:00:00.000Z');

    it.each([
        { doneAt, points: 0, sessions: 3, state: 'done' },
        { doneAt, points: undefined, sessions: 0, state: 'done' },
        { doneAt: null, points: 0, sessions: 3, state: 'parked' },
        { doneAt: null, points: 0, sessions: 0, state: 'parked' },
        { doneAt: null, points: 2, sessions: 1, state: 'in_progress' },
        { doneAt: null, points: undefined, sessions: 1, state: 'in_progress' },
        { doneAt: null, points: 2, sessions: 0, state: 'pending' },
        { doneAt: null, points: undefined, sessions: 0, state: 'pending' },
    ])(
        'derives $state (doneAt $doneAt, points $points, sessions $sessions)',
        ({ doneAt: at, points, sessions, state }) => {
            expect(util.state({ doneAt: at }, points, sessions)).toBe(state);
        },
    );

    it('maps a task to the wire shape with an ISO doneAt', () => {
        const task = {
            id: 't',
            userId: 'u',
            areaId: 'a',
            subCategoryId: null,
            title: 'Read',
            notes: null,
            thisWeek: true,
            isGoal: false,
            doneAt,
            createdAt: doneAt,
            updatedAt: doneAt,
            state: 'done' as const,
        };

        expect(util.mapDto(task)).toEqual({
            id: 't',
            title: 'Read',
            notes: null,
            areaId: 'a',
            subCategoryId: null,
            thisWeek: true,
            isGoal: false,
            doneAt: '2026-12-14T08:00:00.000Z',
            state: 'done',
        });
    });
});
