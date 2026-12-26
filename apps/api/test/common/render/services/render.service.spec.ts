import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { RenderService } from '@common/render/services/render.service';

describe('RenderService', () => {
    const service = new RenderService();
    const card: IRenderCard = {
        format: 'story',
        date: '2026-12-19',
        weekEnd: null,
        minutes: 210,
        prayer: 'fajr',
        address: 'tis3a.app',
    };
    /** Width and height from the PNG header (IHDR). */
    const size = (png: Buffer) => ({
        width: png.readUInt32BE(16),
        height: png.readUInt32BE(20),
    });

    it('renders a story as a 1080×1920 PNG under 1.5 MB in under 2 s', () => {
        const started = performance.now();

        const png = service.card(card);

        expect(performance.now() - started).toBeLessThan(2000);
        expect(png.subarray(1, 4).toString()).toBe('PNG');
        expect(size(png)).toEqual({ width: 1080, height: 1920 });
        expect(png.length).toBeLessThan(1.5 * 1024 * 1024);
    });

    it('renders a post as a 1080×1440 PNG', () => {
        expect(size(service.card({ ...card, format: 'post' }))).toEqual({
            width: 1080,
            height: 1440,
        });
    });

    // Text is drawn as glyph paths, so the SVG pins Arabic shaping (joined letters) and right-to-left order.
    it('matches the golden image', async () => {
        await expect(service.outlined(card)).toMatchFileSnapshot(
            './__golden__/story.svg',
        );
        await expect(
            service.outlined({
                ...card,
                format: 'post',
                minutes: 500,
                prayer: 'isha',
            }),
        ).toMatchFileSnapshot('./__golden__/post-long-night.svg');
        await expect(
            service.outlined({
                ...card,
                date: '2026-12-14',
                weekEnd: '2026-12-20',
                minutes: 1020,
            }),
        ).toMatchFileSnapshot('./__golden__/week-story.svg');
    });
});
