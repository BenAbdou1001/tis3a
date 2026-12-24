import type { ClockService } from '@common/clock/services/clock.service';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { SessionsHttpService } from '@modules/sessions/services/sessions.http.service';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';

describe('SessionsHttpService', () => {
    const sessionsDomain = {
        getList: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        restore: vi.fn(),
        getTimer: vi.fn(),
        startTimer: vi.fn(),
        setTimerTask: vi.fn(),
        pauseTimer: vi.fn(),
        resumeTimer: vi.fn(),
        stopTimer: vi.fn(),
        restoreTimer: vi.fn(),
    };
    const now = new Date('2026-12-16T11:00:30.000Z');
    const service = new SessionsHttpService(
        sessionsDomain as unknown as SessionsDomain,
        new SessionsUtil(),
        { now: () => now } as unknown as ClockService,
    );
    const detail = {
        id: 's',
        areaId: 'a',
        subCategoryId: null,
        taskId: null,
        startedAt: new Date('2026-12-16T08:00:00.000Z'),
        minutes: 30,
        localDate: '2026-12-16',
        block: 'after_fajr',
        source: 'manual',
        startMinute: 540,
        areaName: 'Work',
        subCategoryName: null,
        taskTitle: null,
    };

    it('passes the range to the domain and maps each session', async () => {
        sessionsDomain.getList.mockResolvedValue([detail]);

        const { data } = await service.getList('u', {
            from: '2026-12-14',
            to: '2026-12-20',
        });

        expect(sessionsDomain.getList).toHaveBeenCalledWith(
            'u',
            '2026-12-14',
            '2026-12-20',
        );
        expect(data).toEqual([
            expect.objectContaining({
                id: 's',
                date: '2026-12-16',
                startedAt: '2026-12-16T08:00:00.000Z',
            }),
        ]);
    });

    it('maps the created and the restored session', async () => {
        sessionsDomain.create.mockResolvedValue(detail);
        sessionsDomain.restore.mockResolvedValue(detail);

        expect((await service.create('u', {} as never)).data.id).toBe('s');
        expect((await service.restore('u', 's')).data.areaName).toBe('Work');
        await service.delete('u', 's');
        expect(sessionsDomain.delete).toHaveBeenCalledWith('u', 's');
    });

    it('answers null without a timer, else the timer with the server clock', async () => {
        const timer = {
            areaId: 'a',
            subCategoryId: null,
            taskId: null,
            block: 'after_dhuhr',
            startedAt: new Date('2026-12-16T11:00:00.000Z'),
            targetMinutes: null,
            pausedAt: null,
            pausedSeconds: 0,
            oneOff: false,
        };
        sessionsDomain.getTimer.mockResolvedValue(null);
        expect(await service.getTimer('u')).toEqual({ data: null });

        for (const method of [
            'getTimer',
            'startTimer',
            'setTimerTask',
            'pauseTimer',
            'resumeTimer',
            'restoreTimer',
        ] as const) {
            sessionsDomain[method].mockResolvedValue(timer);
        }
        expect((await service.getTimer('u')).data?.serverNow).toBe(
            '2026-12-16T11:00:30.000Z',
        );
        expect(
            (await service.startTimer('u', { areaId: 'a' })).data.startedAt,
        ).toBe('2026-12-16T11:00:00.000Z');
        await service.setTimerTask('u', { taskId: null });
        expect(sessionsDomain.setTimerTask).toHaveBeenCalledWith('u', null);
        expect((await service.pauseTimer('u')).data.areaId).toBe('a');
        expect((await service.resumeTimer('u')).data.areaId).toBe('a');
        await service.restoreTimer('u', 'r');
        expect(sessionsDomain.restoreTimer).toHaveBeenCalledWith('u', 'r');
    });

    it('maps the stopped session', async () => {
        sessionsDomain.stopTimer.mockResolvedValue({
            discarded: false,
            session: detail,
            askFinishTask: false,
        });

        expect((await service.stopTimer('u')).data).toMatchObject({
            discarded: false,
            askFinishTask: false,
            session: { id: 's', startedAt: '2026-12-16T08:00:00.000Z' },
        });
    });
});
