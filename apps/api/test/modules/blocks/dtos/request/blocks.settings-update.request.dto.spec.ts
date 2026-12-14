import { BlocksSettingsUpdateRequestSchema } from '@modules/blocks/dtos/request/blocks.settings-update.request.dto';

describe('BlocksSettingsUpdateRequestSchema', () => {
    it('accepts known blocks and types', () => {
        const result = BlocksSettingsUpdateRequestSchema.safeParse({
            blocks: [{ block: 'before_fajr', type: 'rest' }],
        });

        expect(result.success).toBe(true);
    });

    it.each([
        ['an unknown block', { blocks: [{ block: 'noon', type: 'rest' }] }],
        [
            'an unknown type',
            { blocks: [{ block: 'before_fajr', type: 'nap' }] },
        ],
        ['an extra key', { blocks: [], extra: 1 }],
        ['a missing list', {}],
    ])('refuses %s', (_name, body) => {
        expect(BlocksSettingsUpdateRequestSchema.safeParse(body).success).toBe(
            false,
        );
    });
});
