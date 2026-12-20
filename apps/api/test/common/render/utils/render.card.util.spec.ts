import type { IRenderCard } from '@common/render/interfaces/render.interface';
import {
    arabicDate,
    cardTree,
    hours,
    ringSvg,
} from '@common/render/utils/render.card.util';

describe('render card util', () => {
    const card: IRenderCard = {
        format: 'story',
        date: '2026-12-19',
        prayers: [380, 760, 930, 1080, 1160],
        minutes: 90,
        sessionCount: 1,
        sessions: [{ startMinute: 600, minutes: 90 }],
        streak: null,
        note: null,
    };

    it('writes hours as h:mm', () => {
        expect(hours(0)).toBe('0:00');
        expect(hours(210)).toBe('3:30');
        expect(hours(605)).toBe('10:05');
    });

    it('writes the date in Arabic with Latin digits', () => {
        expect(arabicDate('2026-12-19')).toBe('السبت، 19 ديسمبر 2026');
    });

    it('draws one arc per session over the track, a whole day included, and a tick per prayer', () => {
        const svg = ringSvg(
            [
                { startMinute: 0, minutes: 60 },
                { startMinute: 0, minutes: 1440 },
            ],
            [300, 720],
            100,
        );

        expect(svg.match(/<path d="M[^"]+ A/g)).toHaveLength(2);
        expect(svg.match(/<path d="M[^"]+ L/g)).toHaveLength(2);
        expect(svg).toContain('<circle ');
        // The whole day takes the large arc.
        expect(svg).toMatch(/0 1 1 [\d.]+,[\d.]+"/);
    });

    it('leaves the streak and the note out when there are none, and sets the note right to left', () => {
        const json = (tree: unknown) => JSON.stringify(tree);

        expect(json(cardTree(card, '<svg/>'))).not.toContain('أطول سلسلة');
        const withNote = json(
            cardTree(
                {
                    ...card,
                    note: 'يوم هادئ',
                    streak: { habitName: 'المشي', days: 3, consistency: 0.5 },
                },
                '<svg/>',
            ),
        );
        expect(withNote).toContain('أطول سلسلة · المشي');
        expect(withNote).toContain('"direction":"rtl"');
        expect(withNote).toContain('50%');
    });
});
