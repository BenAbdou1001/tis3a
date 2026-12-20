import {
    scrubBreadcrumb,
    scrubSentryEvent,
    scrubValue,
} from '@common/observability/utils/observability.scrub.util';

describe('scrubValue', () => {
    it('redacts every sensitive key, at any depth', () => {
        const input = {
            email: 'ana@example.com',
            accessToken: 'abc',
            headers: { authorization: 'Bearer abc.def', Cookie: 'sid=1' },
            note: 'private thought',
            closeNote: 'tired',
            taskTitle: 'Call the bank',
            location: { lat: 36.75, lng: 3.06, latitude: 1, longitude: 2 },
            nested: [{ password: 'x', ok: 'kept' }],
        };

        const out = JSON.stringify(scrubValue(input));

        for (const leaked of [
            'ana@example.com',
            'abc',
            'sid=1',
            'private thought',
            'tired',
            'Call the bank',
            '36.75',
            '3.06',
            '"x"',
        ]) {
            expect(out).not.toContain(leaked);
        }
        expect(out).toContain('kept');
    });

    it('redacts emails and tokens written inside text', () => {
        const out = scrubValue(
            'user ana.b+x@mail.example.com sent Bearer abc123.def and eyJhbGci.eyJzdWIi.sig',
        );

        expect(out).toBe('user [redacted] sent [redacted] and [redacted]');
    });

    it('redacts the bound values of a failed database query', () => {
        expect(
            scrubValue(
                'Failed query: insert into "tasks" ("title") values ($1)\nparams: Call the bank,36.75',
            ),
        ).toBe(
            'Failed query: insert into "tasks" ("title") values ($1)\nparams: [redacted]',
        );
    });

    it('keeps scoped package paths and plain values, and does not mutate the input', () => {
        const input = {
            filename: '/app/node_modules/@sentry/node/build/index.js',
            count: 3,
            flag: false,
            gone: null,
        };

        expect(scrubValue(input)).toEqual(input);
        expect(scrubValue({ email: 'a@b.co' })).toEqual({
            email: '[redacted]',
        });
        expect(input.filename).toContain('@sentry');
    });

    it('stops at a maximum depth', () => {
        let deep: Record<string, unknown> = { leaf: 'x' };
        for (let i = 0; i < 12; i++) {
            deep = { next: deep };
        }

        expect(JSON.stringify(scrubValue(deep))).toContain('[redacted]');
    });
});

describe('scrubSentryEvent', () => {
    it('redacts the signed token of a share link in the path', () => {
        expect(
            scrubSentryEvent({
                request: {
                    url: 'https://api.tis3a.app/v1/share/abc.123.sig.png',
                },
            }).request.url,
        ).toBe('https://api.tis3a.app/v1/share/[redacted]');
    });

    it('drops the user, body, cookies and query string', () => {
        const event = scrubSentryEvent({
            message: 'failed for ana@example.com',
            user: { id: '1', email: 'ana@example.com', ip_address: '1.2.3.4' },
            request: {
                url: 'https://api.tis3a.app/v1/areas/list?token=abc',
                method: 'POST',
                data: { note: 'hello' },
                cookies: { sid: '1' },
                query_string: 'token=abc',
                headers: { authorization: 'Bearer abc', accept: 'json' },
            },
        });

        expect(event).not.toHaveProperty('user');
        expect(event.request).toEqual({
            url: 'https://api.tis3a.app/v1/areas/list',
            method: 'POST',
            headers: { authorization: '[redacted]', accept: 'json' },
        });
        expect(event.message).toBe('failed for [redacted]');
    });

    it('passes an event with no request through', () => {
        expect(scrubSentryEvent({ message: 'boom' })).toEqual({
            message: 'boom',
        });
    });
});

describe('scrubBreadcrumb', () => {
    it('drops clicks, input and console breadcrumbs', () => {
        expect(scrubBreadcrumb({ category: 'ui.click' })).toBeNull();
        expect(scrubBreadcrumb({ category: 'ui.input' })).toBeNull();
        expect(scrubBreadcrumb({ category: 'console' })).toBeNull();
    });

    it('scrubs the others', () => {
        expect(
            scrubBreadcrumb({
                category: 'http',
                data: { url: '/v1/me', token: 'abc' },
            }),
        ).toEqual({
            category: 'http',
            data: { url: '/v1/me', token: '[redacted]' },
        });
    });
});
