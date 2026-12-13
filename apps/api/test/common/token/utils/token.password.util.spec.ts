import { TokenPasswordUtil } from '@common/token/utils/token.password.util';

describe('TokenPasswordUtil', () => {
    const util = new TokenPasswordUtil();

    it('hashes the same password to different values, each verifying only the right password', async () => {
        const [a, b] = await Promise.all([
            util.hash('correct horse'),
            util.hash('correct horse'),
        ]);

        expect(a).not.toBe(b);
        expect(await util.verify('correct horse', a)).toBe(true);
        expect(await util.verify('correct horse', b)).toBe(true);
        expect(await util.verify('wrong horse', a)).toBe(false);
    });

    it.each([[null], [undefined], ['garbage'], ['scrypt$a$b$c']])(
        'answers false for a missing or malformed hash (%s)',
        async stored => {
            expect(await util.verify('x', stored)).toBe(false);
        },
    );
});
