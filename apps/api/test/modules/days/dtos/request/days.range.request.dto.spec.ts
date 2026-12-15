import { DaysRangeRequestSchema } from '@modules/days/dtos/request/days.range.request.dto';

describe('DaysRangeRequestSchema', () => {
    it('refuses a range that ends before it starts, and unknown keys', () => {
        expect(
            DaysRangeRequestSchema.safeParse({
                from: '2026-06-22',
                to: '2026-06-21',
            }).success,
        ).toBe(false);
        expect(
            DaysRangeRequestSchema.safeParse({
                from: '2026-06-21',
                to: '2026-06-21',
                extra: 1,
            }).success,
        ).toBe(false);
    });
});
