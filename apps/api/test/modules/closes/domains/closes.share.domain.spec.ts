import type { ConfigService } from '@nestjs/config';
import type { ClockService } from '@common/clock/services/clock.service';
import { RenderFailedException } from '@common/render/exceptions/render.failed.exception';
import type { RenderService } from '@common/render/services/render.service';
import type { WorkerService } from '@common/worker/services/worker.service';
import { ClosesShareDomain } from '@modules/closes/domains/closes.share.domain';
import { ClosesNotFoundException } from '@modules/closes/exceptions/closes.not-found.exception';
import type { IClosesShareImageRow } from '@modules/closes/interfaces/closes.interface';
import type { ClosesRepository } from '@modules/closes/repositories/closes.repository';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { HabitsDomain } from '@modules/habits/domains/habits.domain';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('ClosesShareDomain', () => {
    const now = new Date('2026-12-19T20:00:00.000Z');
    const secret = 'a-test-secret-of-at-least-32-characters';
    const id = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
    const png = Buffer.from('png');
    const closesRepository = {
        findOneById: vi.fn(),
        findLatestImage: vi.fn(),
        createImage: vi.fn(),
        findImage: vi.fn(),
        claimImage: vi.fn(),
        completeImage: vi.fn(),
        failImage: vi.fn(),
        findImagePng: vi.fn(),
        findDueImages: vi.fn(),
        purgeExpiredImages: vi.fn(),
    };
    const habit = {
        id: 'h1',
        name: 'Quran',
        streak: { current: 4, consistency: 0.75 },
    };
    const habitsDomain = {
        getRecords: vi.fn(async () => ({ habits: [], checks: [] })),
        listAt: vi.fn(() => [habit]),
    };
    const renderService = { card: vi.fn(async () => png) };
    const workerService = { registerIntervalJob: vi.fn() };
    const util = new ClosesUtil();
    const domain = new ClosesShareDomain(
        closesRepository as unknown as ClosesRepository,
        util,
        {
            getOneById: async () => ({ settings: { weekStartDow: 1 } }),
        } as unknown as UsersDomain,
        {
            getAll: async () => [{ id: 'a1', swatch: 'teal' }],
        } as unknown as AreasDomain,
        {
            dayFor: async () => ({
                date: '2026-12-19',
                times: { minutes: { fajr: 380, dhuhr: 760 } },
            }),
        } as unknown as DaysDomain,
        {
            getList: async () => [
                { areaId: 'a1', startMinute: 600, minutes: 90 },
                { areaId: 'a1', startMinute: 900, minutes: 30 },
            ],
        } as unknown as SessionsDomain,
        habitsDomain as unknown as HabitsDomain,
        renderService as unknown as RenderService,
        workerService as unknown as WorkerService,
        { now: () => now } as ClockService,
        {
            getOrThrow: () => ({ apiOrigin: 'http://api.test', secret }),
        } as unknown as ConfigService,
    );
    const image = (
        over: Partial<IClosesShareImageRow> = {},
    ): IClosesShareImageRow => ({
        id,
        closeId: 'c1',
        userId: 'u1',
        format: 'story',
        status: 'pending',
        attempts: 0,
        error: null,
        createdAt: now,
        ...over,
    });

    beforeEach(() => {
        vi.clearAllMocks();
        closesRepository.findOneById.mockResolvedValue({
            id: 'c1',
            localDate: '2026-12-19',
            note: 'A calm day',
        });
        closesRepository.findLatestImage.mockResolvedValue(null);
        closesRepository.createImage.mockResolvedValue(image());
        closesRepository.claimImage.mockImplementation(async (_id, attempts) =>
            image({ attempts: attempts + 1 }),
        );
    });

    it('registers the render queue and the purge', () => {
        domain.onApplicationBootstrap();

        expect(
            workerService.registerIntervalJob.mock.calls.map(([name]) => name),
        ).toEqual(['closes.render', 'closes.purge']);
    });

    it('renders the card of the close and answers a signed 15-minute link', async () => {
        closesRepository.findImage.mockResolvedValue(
            image({ status: 'ready' }),
        );

        const share = await domain.share('u1', 'c1', 'story');

        expect(closesRepository.createImage).toHaveBeenCalledWith(
            'u1',
            'c1',
            'story',
            now,
        );
        expect(renderService.card).toHaveBeenCalledWith({
            format: 'story',
            date: '2026-12-19',
            prayers: [380, 760],
            sessions: [
                { startMinute: 600, minutes: 90, swatch: 'teal' },
                { startMinute: 900, minutes: 30, swatch: 'teal' },
            ],
            minutes: 120,
            sessionCount: 2,
            streak: { habitName: 'Quran', days: 4, consistency: 0.75 },
            note: 'A calm day',
        });
        expect(closesRepository.completeImage).toHaveBeenCalledWith(id, 1, png);
        const expiresAt = new Date('2026-12-19T20:15:00.000Z');
        expect(share).toEqual({
            status: 'ready',
            url: `http://api.test/v1/share/${util.signToken(id, expiresAt, secret)}.png`,
            expiresAt,
        });
    });

    it('reuses a queued image that is waiting for its retry and answers pending', async () => {
        closesRepository.findLatestImage.mockResolvedValue(
            image({ attempts: 1 }),
        );
        closesRepository.findImage.mockResolvedValue(image({ attempts: 1 }));

        expect(await domain.share('u1', 'c1', 'post')).toEqual({
            status: 'pending',
        });
        expect(closesRepository.createImage).not.toHaveBeenCalled();
        expect(closesRepository.claimImage).not.toHaveBeenCalled();
    });

    it('answers render.failed once the image is out of retries', async () => {
        closesRepository.findImage.mockResolvedValue(
            image({ status: 'failed', attempts: 3 }),
        );

        await expect(domain.share('u1', 'c1', 'story')).rejects.toThrow(
            RenderFailedException,
        );
    });

    it("refuses a close that is not the user's", async () => {
        closesRepository.findOneById.mockResolvedValue(null);

        await expect(domain.share('u2', 'c1', 'story')).rejects.toThrow(
            ClosesNotFoundException,
        );
        expect(closesRepository.createImage).not.toHaveBeenCalled();
    });

    it('records a failed render, keeps it pending until the third try, then fails it', async () => {
        renderService.card.mockRejectedValueOnce(new Error('boom'));
        await domain.render(image());
        expect(closesRepository.failImage).toHaveBeenLastCalledWith(
            id,
            1,
            'boom',
            false,
        );

        renderService.card.mockRejectedValueOnce(new Error('boom'));
        await domain.render(
            image({ attempts: 2, createdAt: new Date(now.getTime() - 10_000) }),
        );
        expect(closesRepository.failImage).toHaveBeenLastCalledWith(
            id,
            3,
            'boom',
            true,
        );
    });

    it('renders nothing when another run took the image', async () => {
        closesRepository.claimImage.mockResolvedValue(null);

        await domain.render(image());

        expect(renderService.card).not.toHaveBeenCalled();
    });

    it('serves the PNG of a valid link, and not found for a tampered one', async () => {
        const token = util.signToken(
            id,
            new Date(now.getTime() + 60_000),
            secret,
        );
        closesRepository.findImagePng.mockResolvedValue(png);

        expect(await domain.image(token)).toBe(png);
        expect(closesRepository.findImagePng).toHaveBeenCalledWith(id);
        await expect(domain.image(`${token}x`)).rejects.toThrow(
            ClosesNotFoundException,
        );
    });

    it('purges images older than 24 hours', async () => {
        closesRepository.purgeExpiredImages.mockResolvedValue(2);

        expect(await domain.purge()).toBe(2);
        expect(closesRepository.purgeExpiredImages).toHaveBeenCalledWith(
            new Date('2026-12-18T20:00:00.000Z'),
        );
    });

    it('fails a pending image whose last run died, and renders the due ones', async () => {
        closesRepository.findDueImages.mockResolvedValue([
            image({ attempts: 3, createdAt: new Date(now.getTime() - 70_000) }),
            image({ id: 'i2' }),
        ]);

        await domain.renderDue();

        expect(closesRepository.failImage).toHaveBeenCalledWith(
            id,
            3,
            'The render did not finish',
            true,
        );
        expect(closesRepository.claimImage).toHaveBeenCalledWith('i2', 0);
    });
});
