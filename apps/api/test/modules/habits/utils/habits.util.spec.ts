import { BLOCKS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { IHabitCheck } from '@modules/habits/interfaces/habits.interface';
import { HabitsUtil } from '@modules/habits/utils/habits.util';

describe('HabitsUtil', () => {
    const util = new HabitsUtil();
    const types = Object.fromEntries(
        BLOCKS.map(block => [block, 'focus']),
    ) as Record<Block, BlockType>;
    // Fajr 06:00, Dhuhr 12:30, Asr 15:30, Maghrib 18:00, Isha 19:00.
    const day = blocksForDay(
        { fajr: 360, dhuhr: 750, asr: 930, maghrib: 1080, isha: 1140 },
        types,
    );

    describe('habitWindow', () => {
        it('ends a before-block habit at the prayer', () => {
            expect(util.habitWindow('before_asr', 60, day)).toEqual({
                block: 'before_asr',
                startMinute: 870,
                endMinute: 930,
                moved: false,
            });
        });

        it('starts an after-block habit with the block', () => {
            const after = day.find(block => block.name === 'after_fajr');

            expect(util.habitWindow('after_fajr', 30, day)).toMatchObject({
                startMinute: after?.startMinute,
                endMinute: (after?.startMinute ?? 0) + 30,
            });
        });

        it('caps the length to the block', () => {
            const before = day.find(block => block.name === 'before_asr');
            const window = util.habitWindow('before_asr', 90, day);

            expect(window.endMinute - window.startMinute).toBe(
                before?.durationMinutes,
            );
        });

        it('moves a habit of a dropped block across the prayer gap and flags it', () => {
            // Maghrib to Isha is 60 minutes: the before_isha share (24) is under 30, so it is dropped.
            expect(
                day.find(block => block.name === 'before_isha')?.exists,
            ).toBe(false);

            expect(util.habitWindow('before_isha', 30, day)).toEqual({
                block: 'after_maghrib',
                startMinute: 1110,
                endMinute: 1140,
                moved: true,
            });
        });
    });

    describe('status', () => {
        const window = {
            block: 'before_asr' as const,
            startMinute: 870,
            endMinute: 930,
            moved: false,
        };
        const check = (late: boolean) => ({ late }) as IHabitCheck;

        it.each([
            [869, undefined, 'upcoming'],
            [870, undefined, 'now'],
            [930, undefined, 'missed'],
            [900, check(false), 'done'],
            [1000, check(true), 'late'],
        ] as const)('at minute %i is %s', (minute, done, status) => {
            expect(util.status(window, minute, done)).toBe(status);
        });
    });

    it('maps a habit to its DTO with the window in HH:MM', () => {
        const at = new Date('2026-12-19T10:00:00.000Z');

        expect(
            util.mapDto({
                id: 'h1',
                userId: 'u1',
                name: 'Quran',
                swatch: 'teal',
                block: 'before_asr',
                minutes: 60,
                position: 0,
                archivedAt: null,
                createdAt: at,
                updatedAt: at,
                window: {
                    block: 'before_asr',
                    startMinute: 870,
                    endMinute: 930,
                    moved: false,
                },
                status: 'now',
            }),
        ).toEqual({
            id: 'h1',
            name: 'Quran',
            swatch: 'teal',
            block: 'before_asr',
            minutes: 60,
            position: 0,
            window: {
                block: 'before_asr',
                start: '14:30',
                end: '15:30',
                moved: false,
            },
            status: 'now',
        });
    });
});
