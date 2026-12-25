import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { RenderService } from '@common/render/services/render.service';

describe('RenderService', () => {
    const service = new RenderService();
    const card: IRenderCard = {
        format: 'story',
        date: '2026-12-19',
        prayers: [380, 760, 930, 1080, 1160],
        minutes: 210,
        sessionCount: 3,
        sessions: [
            { startMinute: 480, minutes: 90, swatch: 'rose' },
            { startMinute: 840, minutes: 60, swatch: 'ochre' },
            { startMinute: 980, minutes: 60, swatch: 'slate' },
        ],
        streak: { habitName: 'قراءة القرآن', days: 12, consistency: 0.86 },
        note: 'يوم هادئ والحمد لله',
    };
    /** Width and height from the PNG header (IHDR). */
    const size = (png: Buffer) => ({
        width: png.readUInt32BE(16),
        height: png.readUInt32BE(20),
    });

    it('renders a story as a 1080×1920 PNG under 1.5 MB in under 2 s', async () => {
        // The first render of a process also starts satori's WASM engine; time one that is warm.
        await service.cardSvg({ ...card, format: 'post' });
        const started = performance.now();

        const png = await service.card(card);

        expect(performance.now() - started).toBeLessThan(2000);
        expect(png.subarray(1, 4).toString()).toBe('PNG');
        expect(size(png)).toEqual({ width: 1080, height: 1920 });
        expect(png.length).toBeLessThan(1.5 * 1024 * 1024);
    });

    it('renders a post as a 1080×1440 PNG', async () => {
        expect(size(await service.card({ ...card, format: 'post' }))).toEqual({
            width: 1080,
            height: 1440,
        });
    });

    // Text is drawn as glyph paths, so the SVG pins Arabic shaping (joined letters) and right-to-left order.
    it('matches the golden image', async () => {
        await expect(await service.cardSvg(card)).toMatchFileSnapshot(
            './__golden__/story.svg',
        );
        await expect(
            await service.cardSvg({
                ...card,
                format: 'post',
                streak: null,
                note: null,
            }),
        ).toMatchFileSnapshot('./__golden__/post-without-streak-or-note.svg');
    });
});
