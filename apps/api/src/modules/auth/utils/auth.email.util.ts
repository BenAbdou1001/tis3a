import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IAppConfig } from '@configs/app.config';
import type { IAuthEmail } from '@modules/auth/interfaces/auth.interface';

interface IAuthEmailContent {
    subject: string;
    heading: string;
    body: string;
    action: string;
    link: string;
    note: string;
}

/** Arabic transactional emails: subject, plain text and simple HTML with the تسعة mark. */
@Injectable()
export class AuthEmailUtil {
    private readonly webOrigin: string;

    constructor(configService: ConfigService) {
        this.webOrigin =
            configService.getOrThrow<IAppConfig['cors']>('app.cors').origin;
    }

    private escape(value: string): string {
        return value
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    private render(content: IAuthEmailContent): IAuthEmail {
        const { subject, heading, body, action, link, note } = content;
        const text = `${heading}\n\n${body}\n\n${action}:\n${link}\n\n${note}\n\nتسعة`;
        const html = `<!doctype html>
<html lang="ar" dir="rtl">
<body style="margin:0;padding:24px;background:#F3F1EC;font-family:Alexandria,Tahoma,Arial,sans-serif;color:#0E0E10">
<table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #E3E0D8;border-radius:12px">
<tr><td style="padding:24px">
<div style="display:inline-block;padding:4px 14px;background:#2F45E0;color:#ffffff;border-radius:8px;font-size:20px;font-weight:700">تسعة</div>
<h1 style="font-size:20px;margin:20px 0 8px">${this.escape(heading)}</h1>
<p style="font-size:15px;line-height:1.8;margin:0 0 20px">${this.escape(body)}</p>
<p style="margin:0 0 20px"><a href="${this.escape(link)}" style="display:inline-block;padding:12px 24px;background:#2F45E0;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:600">${this.escape(action)}</a></p>
<p style="font-size:13px;line-height:1.8;color:#6B6A66;margin:0">${this.escape(note)}</p>
</td></tr>
</table>
</body>
</html>`;

        return { subject, text, html };
    }

    private link(path: string, token: string): string {
        return `${this.webOrigin}${path}?token=${encodeURIComponent(token)}`;
    }

    passwordReset(token: string): IAuthEmail {
        return this.render({
            subject: 'إعادة تعيين كلمة المرور · تسعة',
            heading: 'إعادة تعيين كلمة المرور',
            body: 'وصلنا طلب لإعادة تعيين كلمة مرور حسابك في تسعة. الرابط صالح لمدة ساعة واحدة ويُستعمل مرة واحدة.',
            action: 'تعيين كلمة مرور جديدة',
            link: this.link('/reset-password', token),
            note: 'إن لم تطلب ذلك فتجاهل هذه الرسالة، ولن يتغيّر شيء في حسابك.',
        });
    }

    emailVerification(token: string): IAuthEmail {
        return this.render({
            subject: 'تحقق من بريدك الإلكتروني · تسعة',
            heading: 'مرحبًا بك في تسعة',
            body: 'أكّد بريدك الإلكتروني لإكمال حسابك. الرابط صالح لمدة 24 ساعة ويُستعمل مرة واحدة.',
            action: 'تأكيد البريد الإلكتروني',
            link: this.link('/verify-email', token),
            note: 'إن لم تنشئ حسابًا في تسعة فتجاهل هذه الرسالة.',
        });
    }
}
