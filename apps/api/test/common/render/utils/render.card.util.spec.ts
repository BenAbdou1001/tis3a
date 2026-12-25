import type { IRenderCard } from '@common/render/interfaces/render.interface';
import {
    arabicDate,
    cardTree,
    hours,
    skySvg,
} from '@common/render/utils/render.card.util';

describe('render card util', () => {
    const card: IRenderCard = {
        format: 'story',
        date: '2026-12-19',
        prayers: [380, 760, 930, 1080, 1160],
        minutes: 90,
        sessionCount: 1,
        sessions: [{ startMinute: 600, minutes: 90, swatch: 'teal' }],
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

    it('draws the sky from Fajr to Isha: a line per session in its colour, a point per prayer', () => {
        const svg = skySvg(card.sessions, card.prayers, 600);

        expect(svg.match(/stroke="#5CBAC2"/g)).toHaveLength(1);
        expect(svg.match(/r="8"/g)).toHaveLength(5);
        // Fajr starts at the right, 5% above the horizon; the moon stands on Isha.
        expect(svg).toContain('translate(1074.1 466.5)');
        expect(svg.match(/translate\(125\.9 466\.5\)/g)).toHaveLength(2);
    });

    it('makes room for work before Fajr and after Isha', () => {
        const night = [
            { startMinute: 180, minutes: 60, swatch: 'teal' as const },
            { startMinute: 1300, minutes: 60, swatch: 'teal' as const },
        ];
        const svg = skySvg(night, card.prayers, 600);

        expect(svg).toContain('d="M1074.1 466.5 A');
        expect(svg).toContain(' 125.9 466.5" stroke="#5CBAC2"');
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
