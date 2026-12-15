import { DaysGetRequestSchema } from '@modules/days/dtos/request/days.get.request.dto';

describe('days request schemas', () => {
    it.each(['2026-02-30', '2026-6-21', 'today', ''])(
        'refuses the date %j',
        date => {
            expect(DaysGetRequestSchema.safeParse({ date }).success).toBe(
                false,
            );
        },
    );

    it('accepts a real date', () => {
        expect(
            DaysGetRequestSchema.safeParse({ date: '2028-02-29' }).success,
        ).toBe(true);
    });
});
