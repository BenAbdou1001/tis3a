import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { cardSvg, timeSpans } from '@common/render/utils/render.card.util';

describe('render card util', () => {
    const marks = { ink: 'ink-mark', paper: 'paper-mark' };
    const card: IRenderCard = {
        format: 'story',
        date: '2026-12-19',
        weekEnd: null,
        minutes: 210,
        prayer: 'fajr',
        address: 'tis3a.app',
    };
    const words = (svg: string) => svg.replace(/<[^>]+>/g, '');

    it.each([
        [0, 'يوم راحة'],
        [5, '5 دقائق'],
        [45, '45 دقيقة'],
        [60, 'ساعة واحدة'],
        [61, 'ساعة ودقيقة واحدة'],
        [125, 'ساعتان و5 دقائق'],
        [180, '3 ساعات'],
        [210, '3 ساعات و30 دقيقة'],
        [668, '11 ساعة و8 دقائق'],
    ])('writes %i minutes by the Arabic number rules', (minutes, expected) => {
        expect(words(timeSpans(minutes))).toBe(expected);
    });

    it('shows the time, the day on the calendar and where to find tis3a', () => {
        const shown = words(cardSvg(card, marks));

        for (const part of [
            'حصيلة يومي',
            '3 ساعات و30 دقيقة',
            'تركيزٌ هادئ، بعيدًا عن كل ما يشتّت',
            '19ديسمبر',
            'نظّم يومك حول الصلوات',
            'tis3a.app',
        ]) {
            expect(shown).toContain(part);
        }
    });

    it('names the days of a week, and both months when it spans two', () => {
        const week = { ...card, date: '2026-12-14', weekEnd: '2026-12-20' };
        const shown = words(cardSvg(week, marks));

        for (const part of [
            'حصيلة أسبوعي',
            '14–20ديسمبر',
            'نظّم أسبوعك حول الصلوات',
        ]) {
            expect(shown).toContain(part);
        }
        const two = words(
            cardSvg(
                { ...week, date: '2026-12-28', weekEnd: '2027-01-03' },
                marks,
            ),
        );
        expect(two).toContain('28 ديسمبر');
        expect(two).toContain('3 يناير');
    });

    it('leaves the focus line out of a day of rest', () => {
        expect(words(cardSvg({ ...card, minutes: 0 }, marks))).not.toContain(
            'تركيزٌ',
        );
    });

    it('takes the paper mark at night', () => {
        const mark = Buffer.from('paper-mark').toString('base64');

        expect(cardSvg(card, marks)).not.toContain(mark);
        expect(cardSvg({ ...card, prayer: 'isha' }, marks)).toContain(mark);
    });

    it('writes a long address smaller', () => {
        const address = 'web-production-0123456.up.example.app';

        expect(cardSvg({ ...card, address }, marks)).toContain(
            'font-size="25" font-weight="700" fill="#2F45E0">' + address,
        );
    });
});
