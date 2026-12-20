import { ClosesUtil } from '@modules/closes/utils/closes.util';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';

describe('ClosesUtil', () => {
    const util = new ClosesUtil();
    const filled = (cells: (string | null)[]) =>
        cells.flatMap((areaId, index) => (areaId ? [[index, areaId]] : []));

    it('fills three cells for a 90-minute session', () => {
        const cells = util.cells([
            { areaId: 'a', startMinute: 600, minutes: 90 },
        ]);

        expect(cells).toHaveLength(48);
        expect(filled(cells)).toEqual([
            [20, 'a'],
            [21, 'a'],
            [22, 'a'],
        ]);
    });

    it('rounds to the nearest cell, fills at least one, keeps the first area and stops at midnight', () => {
        const cells = util.cells([
            { areaId: 'a', startMinute: 615, minutes: 10 },
            { areaId: 'b', startMinute: 620, minutes: 60 },
            { areaId: 'c', startMinute: 1410, minutes: 90 },
        ]);

        expect(filled(cells)).toEqual([
            [21, 'a'],
            [22, 'b'],
            [47, 'c'],
        ]);
        expect(
            filled(
                util.cells([{ areaId: 'd', startMinute: 1425, minutes: 15 }]),
            ),
        ).toEqual([[47, 'd']]);
    });

    it('names the habit with the longest current streak, or none', () => {
        const habit = (id: string, current: number) =>
            ({ id, name: id, streak: { current } }) as IHabitsItem;

        expect(
            util.longestStreak([habit('Quran', 3), habit('Walk', 5)]),
        ).toEqual({ habitId: 'Walk', habitName: 'Walk', days: 5 });
        expect(util.longestStreak([habit('Quran', 0)])).toBeNull();
    });

    it('maps a close to the wire', () => {
        expect(
            util.mapDto({
                id: 'c1',
                userId: 'u1',
                localDate: '2026-12-19',
                mode: 'quiet',
                note: null,
                closedAt: new Date('2026-12-19T20:00:00.000Z'),
                locksAt: new Date('2026-12-20T05:20:00.000Z'),
                undoneAt: null,
            }),
        ).toEqual({
            id: 'c1',
            date: '2026-12-19',
            mode: 'quiet',
            note: null,
            closedAt: '2026-12-19T20:00:00.000Z',
            locksAt: '2026-12-20T05:20:00.000Z',
        });
    });

    describe('share links', () => {
        const id = '0b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';
        const secret = 'a-test-secret-of-at-least-32-characters';
        const expiresAt = new Date('2026-12-19T20:15:00.000Z');
        const before = new Date('2026-12-19T20:14:59.000Z');
        const token = util.signToken(id, expiresAt, secret);

        it('reads the image id back from a valid token before it expires', () => {
            expect(token).toMatch(new RegExp(`^${id}\\.1797711300\\.[\\w-]+$`));
            expect(util.verifyToken(token, before, secret)).toBe(id);
        });

        it('refuses an expired, tampered, foreign or malformed token', () => {
            const [, expires, signature] = token.split('.');
            const otherId = '1b0b8b6e-8f0f-4a53-9a43-2a5f3f2d9e11';

            expect(util.verifyToken(token, expiresAt, secret)).toBeNull();
            expect(
                util.verifyToken(
                    `${otherId}.${expires}.${signature}`,
                    before,
                    secret,
                ),
            ).toBeNull();
            expect(
                util.verifyToken(
                    `${id}.${Number(expires) + 60}.${signature}`,
                    before,
                    secret,
                ),
            ).toBeNull();
            expect(
                util.verifyToken(
                    token,
                    before,
                    'another-secret-of-32-characters!!',
                ),
            ).toBeNull();
            for (const bad of [
                '',
                'x.y.z',
                `${id}.${expires}`,
                `${token}.x`,
                `${id}.soon.${signature}`,
            ]) {
                expect(util.verifyToken(bad, before, secret)).toBeNull();
            }
        });
    });

    it('retries a pending image after 0, 2 and 10 s from its creation, then never again', () => {
        const createdAt = new Date('2026-12-19T20:00:00.000Z');
        const image = (
            attempts: number,
            status: 'pending' | 'ready' = 'pending',
        ) => ({
            id: 'i1',
            closeId: 'c1',
            userId: 'u1',
            format: 'story' as const,
            status,
            attempts,
            error: null,
            createdAt,
        });
        const at = (seconds: number) =>
            new Date(createdAt.getTime() + seconds * 1000);

        expect(util.shareDue(image(0), at(0))).toBe(true);
        expect(util.shareDue(image(1), at(1))).toBe(false);
        expect(util.shareDue(image(1), at(2))).toBe(true);
        expect(util.shareDue(image(2), at(9))).toBe(false);
        expect(util.shareDue(image(2), at(10))).toBe(true);
        expect(util.shareDue(image(3), at(3600))).toBe(false);
        expect(util.shareDue(image(0, 'ready'), at(0))).toBe(false);
    });

    it('calls a pending image stuck 60 s after its last try was due', () => {
        const createdAt = new Date('2026-12-19T20:00:00.000Z');
        const row = (attempts: number) => ({
            id: 'i1',
            closeId: 'c1',
            userId: 'u1',
            format: 'story' as const,
            status: 'pending' as const,
            attempts,
            error: null,
            createdAt,
        });
        const at = (seconds: number) =>
            new Date(createdAt.getTime() + seconds * 1000);

        expect(util.shareStuck(row(3), at(69))).toBe(false);
        expect(util.shareStuck(row(3), at(70))).toBe(true);
        expect(util.shareStuck(row(2), at(3600))).toBe(false);
    });

    it('puts the note on the card only under 80 characters', () => {
        expect(util.cardNote(null)).toBeNull();
        expect(util.cardNote('')).toBeNull();
        expect(util.cardNote('x'.repeat(79))).toBe('x'.repeat(79));
        expect(util.cardNote('x'.repeat(80))).toBeNull();
    });
});
