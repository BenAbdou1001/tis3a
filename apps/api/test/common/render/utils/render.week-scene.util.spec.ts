import { RenderObjects } from '@common/render/constants/render.constant';
import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { weekSceneSvg } from '@common/render/utils/render.week-scene.util';

describe('render week scene util', () => {
    const card: IRenderCard = {
        format: 'post',
        date: '2026-12-14',
        weekEnd: '2026-12-20',
        minutes: 60,
        prayer: 'fajr',
        address: 'tis3a.app',
    };
    const drawn = (hours: number) =>
        weekSceneSvg({ ...card, minutes: hours * 60 });

    it('grows one plant for each started hour, up to 21, then brings the cat', () => {
        const desks = Array.from({ length: 23 }, (_, hours) => drawn(hours));

        expect(new Set(desks).size).toBe(23);
        expect(weekSceneSvg({ ...card, minutes: 1 })).toBe(drawn(1));
        expect(drawn(60)).toBe(drawn(22));
        expect(drawn(21)).not.toContain(RenderObjects.cat);
        expect(drawn(22)).toContain(RenderObjects.cat);
    });

    it('always has seven pots on the desk', () => {
        expect(drawn(0).split('M-44 -90 H44')).toHaveLength(8);
    });
});
