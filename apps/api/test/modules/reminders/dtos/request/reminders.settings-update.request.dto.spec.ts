import { RemindersSettingsUpdateRequestSchema } from '@modules/reminders/dtos/request/reminders.settings-update.request.dto';

describe('RemindersSettingsUpdateRequestSchema', () => {
    it.each([0, 5, 10, 15, 30])('accepts a lead time of %i', leadMinutes => {
        expect(
            RemindersSettingsUpdateRequestSchema.safeParse({ leadMinutes })
                .success,
        ).toBe(true);
    });

    it.each([20, -5, 1, 15.5, '15'])(
        'refuses a lead time of %j',
        leadMinutes => {
            expect(
                RemindersSettingsUpdateRequestSchema.safeParse({ leadMinutes })
                    .success,
            ).toBe(false);
        },
    );

    it('accepts a partial prayers map and refuses unknown prayers and keys', () => {
        const parse = (body: unknown) =>
            RemindersSettingsUpdateRequestSchema.safeParse(body).success;

        expect(parse({ prayers: { asr: false } })).toBe(true);
        expect(parse({})).toBe(true);
        expect(parse({ prayers: { duha: true } })).toBe(false);
        expect(parse({ muted: true })).toBe(false);
    });
});
