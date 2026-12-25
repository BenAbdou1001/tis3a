import type { ClosesDomain } from '@modules/closes/domains/closes.domain';
import type { ClosesShareDomain } from '@modules/closes/domains/closes.share.domain';
import type { IClosesPreview } from '@modules/closes/interfaces/closes.interface';
import { ClosesHttpService } from '@modules/closes/services/closes.http.service';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import type { DaysUtil } from '@modules/days/utils/days.util';
import type { HabitsUtil } from '@modules/habits/utils/habits.util';
import type { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('ClosesHttpService', () => {
    const closesDomain = { preview: vi.fn() };
    const closesShareDomain = { share: vi.fn() };
    const habitsUtil = { mapDto: vi.fn(habit => ({ habit: habit.id })) };
    const daysUtil = { mapDto: vi.fn(day => ({ prayers: [day.date] })) };
    const tasksUtil = { mapDto: vi.fn(task => ({ task: task.id })) };
    const service = new ClosesHttpService(
        closesDomain as unknown as ClosesDomain,
        closesShareDomain as unknown as ClosesShareDomain,
        new ClosesUtil(),
        daysUtil as unknown as DaysUtil,
        habitsUtil as unknown as HabitsUtil,
        tasksUtil as unknown as TasksUtil,
    );

    it('maps the preview with the prayers, habits and tasks mapped by their utils', async () => {
        closesDomain.preview.mockResolvedValue({
            day: { date: '2026-12-19' },
            sessions: [
                {
                    id: 's1',
                    areaId: 'a1',
                    startMinute: 600,
                    minutes: 90,
                },
            ],
            sessionCount: 1,
            minutes: 90,
            habits: [{ id: 'h1' }],
            unfinishedTasks: [{ id: 't1' }],
            tomorrow: {
                block: 'after_fajr',
                startMinute: 420,
                areaId: 'a1',
                task: { id: 't2' },
            },
            streak: null,
            close: null,
        } as unknown as IClosesPreview);

        const { data } = await service.preview('u1', '2026-12-19');

        expect(data).toMatchObject({
            date: '2026-12-19',
            prayers: ['2026-12-19'],
            habits: [{ habit: 'h1' }],
            unfinishedTasks: [{ task: 't1' }],
            tomorrow: {
                block: 'after_fajr',
                areaId: 'a1',
                task: { task: 't2' },
            },
            close: null,
        });
        expect(data?.sessions).toEqual([
            { areaId: 'a1', startMinute: 600, minutes: 90 },
        ]);
    });

    it('maps a ready share with its expiry as ISO, and a pending one as is', async () => {
        closesShareDomain.share.mockResolvedValueOnce({
            status: 'ready',
            url: 'http://localhost:4000/v1/share/t.png',
            expiresAt: new Date('2026-12-19T20:15:00.000Z'),
        });
        expect(
            (await service.share('u1', 'c1', { format: 'story' })).data,
        ).toEqual({
            status: 'ready',
            url: 'http://localhost:4000/v1/share/t.png',
            expiresAt: '2026-12-19T20:15:00.000Z',
        });
        expect(closesShareDomain.share).toHaveBeenCalledWith(
            'u1',
            { closeId: 'c1' },
            'story',
        );

        closesShareDomain.share.mockResolvedValueOnce({ status: 'pending' });
        expect(
            (await service.share('u1', 'c1', { format: 'post' })).data,
        ).toEqual({ status: 'pending' });
    });
});
