import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { SessionsHttpService } from '@modules/sessions/services/sessions.http.service';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';

describe('SessionsHttpService', () => {
    const sessionsDomain = {
        getList: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        restore: vi.fn(),
    };
    const service = new SessionsHttpService(
        sessionsDomain as unknown as SessionsDomain,
        new SessionsUtil(),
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
});
