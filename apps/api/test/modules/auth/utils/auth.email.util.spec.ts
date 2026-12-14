import type { ConfigService } from '@nestjs/config';
import { AuthEmailUtil } from '@modules/auth/utils/auth.email.util';

const util = new AuthEmailUtil({
    getOrThrow: () => ({ origin: 'https://tis3a.test' }),
} as unknown as ConfigService);

describe('AuthEmailUtil', () => {
    it('builds the Arabic reset email with the link in text and html', () => {
        const email = util.passwordReset('a-b_c');

        expect(email.subject).toContain('كلمة المرور');
        expect(email.text).toContain(
            'https://tis3a.test/reset-password?token=a-b_c',
        );
        expect(email.html).toContain(
            'href="https://tis3a.test/reset-password?token=a-b_c"',
        );
        expect(email.html).toContain('dir="rtl"');
        expect(email.html).toContain('تسعة');
    });

    it('builds the Arabic verification email', () => {
        const email = util.emailVerification('tok');

        expect(email.subject).toContain('بريدك');
        expect(email.text).toContain(
            'https://tis3a.test/verify-email?token=tok',
        );
    });

    it('escapes the token in the html and url-encodes it in the link', () => {
        const email = util.passwordReset('"><b>&');

        expect(email.html).not.toContain('"><b>');
        expect(email.html).toContain('%22%3E%3Cb%3E%26');
    });
});
