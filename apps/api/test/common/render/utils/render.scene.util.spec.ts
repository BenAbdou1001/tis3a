import { PRAYERS } from '@tis3a/contracts';
import { RenderLights } from '@common/render/constants/render.constant';
import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { sceneSvg } from '@common/render/utils/render.scene.util';

describe('render scene util', () => {
    const card: IRenderCard = {
        format: 'post',
        date: '2026-12-19',
        weekEnd: null,
        minutes: 0,
        prayer: 'fajr',
        address: 'tis3a.app',
    };

    it('puts one more thing on the desk for each started hour, up to eight', () => {
        const shapes = (minutes: number) =>
            sceneSvg({ ...card, minutes }).split('<').length;
        const desks = [0, 1, 61, 121, 181, 241, 301, 361, 421].map(shapes);

        expect(desks).toEqual([...new Set(desks)].sort((a, b) => a - b));
        expect(shapes(60)).toBe(shapes(1));
        expect(shapes(900)).toBe(desks.at(-1));
    });

    it.each(PRAYERS)('lights the room for %s', prayer => {
        expect(sceneSvg({ ...card, prayer })).toContain(
            RenderLights[prayer].wall,
        );
    });
});
