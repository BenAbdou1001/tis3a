import { RemindersUnsubscribeRequestSchema } from '@modules/reminders/dtos/request/reminders.unsubscribe.request.dto';

describe('RemindersUnsubscribeRequestSchema', () => {
    it('needs a non-empty endpoint and nothing else', () => {
        const parse = (body: unknown) =>
            RemindersUnsubscribeRequestSchema.safeParse(body).success;

        expect(parse({ endpoint: 'https://push.example/a' })).toBe(true);
        expect(parse({ endpoint: '' })).toBe(false);
        expect(parse({})).toBe(false);
        expect(parse({ endpoint: 'x', extra: 1 })).toBe(false);
    });
});
