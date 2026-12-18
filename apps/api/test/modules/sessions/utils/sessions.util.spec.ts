import { BLOCKS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';

describe('SessionsUtil', () => {
    const util = new SessionsUtil();
    // Algiers, ISNA, 2026-06-21 (the A0.4 fixture): after_fajr 269–710, before_dhuhr 710–770, Dhuhr gap 770–800,
    // after_dhuhr 800–941; before_isha is dropped that day (after_maghrib 1240–1300, after_isha 1330–1440).
    const blocks = blocksForDay(
        { fajr: 239, dhuhr: 770, asr: 1001, maghrib: 1210, isha: 1300 },
        Object.fromEntries(BLOCKS.map(b => [b, 'focus'])) as Record<
            Block,
            BlockType
        >,
    );

    it.each([
        // one minute before the after_fajr / before_dhuhr boundary: the earlier block
        [709, 'after_fajr'],
        [710, 'before_dhuhr'],
        // in the Dhuhr prayer gap: the last block before it
        [785, 'before_dhuhr'],
        [800, 'after_dhuhr'],
        // the Isha gap follows a dropped before_isha: the last existing block
        [1310, 'after_maghrib'],
        [0, 'before_fajr'],
        [1439, 'after_isha'],
    ])('files a start at minute %i under %s', (minute, want) => {
        expect(util.blockAt(blocks, minute)).toBe(want);
    });

    it('files a start before the first existing block under that block', () => {
        const late = blocks.map(block =>
            block.name === 'before_fajr' ? { ...block, exists: false } : block,
        );

        expect(util.blockAt(late, 0)).toBe('after_fajr');
    });

    it('maps a session to the wire shape', () => {
        const startedAt = new Date('2026-12-16T08:00:00.000Z');

        expect(
            util.mapDto({
                id: 's',
                userId: 'u',
                areaId: 'a',
                subCategoryId: null,
                taskId: 't',
                startedAt,
                minutes: 60,
                localDate: '2026-12-16',
                block: 'after_fajr',
                source: 'manual',
                deletedAt: null,
                createdAt: new Date(),
                startMinute: 540,
                areaName: 'Work',
                subCategoryName: null,
                taskTitle: 'Draft',
            }),
        ).toEqual({
            id: 's',
            areaId: 'a',
            areaName: 'Work',
            subCategoryId: null,
            subCategoryName: null,
            taskId: 't',
            taskTitle: 'Draft',
            date: '2026-12-16',
            startMinute: 540,
            minutes: 60,
            startedAt: '2026-12-16T08:00:00.000Z',
            block: 'after_fajr',
            source: 'manual',
        });
    });

    describe('timer', () => {
        const timer = (changes: object = {}) => ({
            userId: 'u',
            areaId: 'a',
            subCategoryId: null,
            taskId: 't',
            block: 'after_dhuhr' as const,
            startedAt: new Date('2026-12-16T11:00:00.000Z'),
            targetMinutes: 60,
            pausedAt: null,
            pausedSeconds: 0,
            oneOff: false,
            discardedAt: null,
            restoreToken: null,
            pauseTokenHash: null,
            stopTokenHash: null,
            actionTokensExpireAt: null,
            createdAt: new Date('2026-12-16T11:00:00.000Z'),
            ...changes,
        });

        it('counts now − start − paused seconds, and stops counting while paused', () => {
            const now = new Date('2026-12-16T11:10:00.900Z');

            expect(util.elapsedSeconds(timer(), now)).toBe(600);
            expect(
                util.elapsedSeconds(timer({ pausedSeconds: 290 }), now),
            ).toBe(310);
            expect(
                util.elapsedSeconds(
                    timer({
                        pausedSeconds: 30,
                        pausedAt: new Date('2026-12-16T11:05:00.000Z'),
                    }),
                    now,
                ),
            ).toBe(270);
        });

        it('cuts each instant to its second, so sub-second pauses do not drift', () => {
            // Started at .000, paused 1.8 s across two cuts (10.9–11.7 and 20.3–21.3): the resume adds 1 + 1.
            expect(
                util.elapsedSeconds(
                    timer({ pausedSeconds: 2 }),
                    new Date('2026-12-16T11:05:01.100Z'),
                ),
            ).toBe(299);
        });

        it.each([
            [300, 5],
            [329, 5],
            [330, 6],
            [86_400, 1440],
            [90_000, 1440],
        ])('saves %i s as %i minutes', (seconds, minutes) => {
            expect(util.timerMinutes(seconds)).toBe(minutes);
        });

        it('maps the timer with the server clock, and a stop either way', () => {
            const now = new Date('2026-12-16T11:01:00.000Z');

            expect(
                util.mapTimerDto(
                    timer({ pausedAt: now, pausedSeconds: 4 }),
                    now,
                ),
            ).toEqual({
                areaId: 'a',
                subCategoryId: null,
                taskId: 't',
                block: 'after_dhuhr',
                startedAt: '2026-12-16T11:00:00.000Z',
                targetMinutes: 60,
                pausedAt: '2026-12-16T11:01:00.000Z',
                pausedSeconds: 4,
                oneOff: false,
                serverNow: '2026-12-16T11:01:00.000Z',
            });
            expect(
                util.mapTimerStopDto({ discarded: true, restoreToken: 'r' }),
            ).toEqual({ discarded: true, restoreToken: 'r' });
            expect(
                util.mapTimerStopDto({
                    discarded: false,
                    askFinishTask: true,
                    session: {
                        id: 's',
                        userId: 'u',
                        areaId: 'a',
                        subCategoryId: null,
                        taskId: 't',
                        startedAt: new Date('2026-12-16T11:00:00.000Z'),
                        minutes: 5,
                        localDate: '2026-12-16',
                        block: 'after_dhuhr',
                        source: 'timer',
                        deletedAt: null,
                        createdAt: now,
                        startMinute: 720,
                        areaName: 'Work',
                        subCategoryName: null,
                        taskTitle: 'Draft',
                    },
                }),
            ).toMatchObject({
                discarded: false,
                askFinishTask: true,
                session: { id: 's', minutes: 5, source: 'timer' },
            });
        });
    });
});
