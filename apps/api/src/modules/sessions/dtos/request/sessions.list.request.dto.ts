import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';
import { SessionsListMaxDays } from '@modules/sessions/constants/sessions.constant';

const day = z
    .string()
    .refine(value => calendarDay(value) !== null, 'Not a real YYYY-MM-DD date');

/**
 * Validates the query of GET /v1/sessions/list (contracts `SessionListQuery`): `from` ≤ `to`, at most 42 days.
 * @public
 */
export const SessionsListRequestSchema = z
    .object({ from: day, to: day })
    .strict()
    .refine(({ from, to }) => from <= to, {
        path: ['to'],
        message: '`to` is before `from`',
    })
    .refine(
        ({ from, to }) =>
            (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1 <=
            SessionsListMaxDays,
        { path: ['to'], message: `At most ${SessionsListMaxDays} days` },
    );

/**
 * Query of GET /v1/sessions/list.
 * @public
 */
export type SessionsListRequestDto = z.infer<typeof SessionsListRequestSchema>;
