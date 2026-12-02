import * as Sentry from '@sentry/nestjs';
import {
    captureServerError,
    initSentry,
    requestIdOf,
} from '@common/observability/utils/observability.sentry.util';

vi.mock('@sentry/nestjs', () => ({
    init: vi.fn(),
    withScope: vi.fn((callback: (scope: unknown) => void) =>
        callback({ setTag: vi.fn() }),
    ),
    captureException: vi.fn(),
}));

describe('observability sentry util', () => {
    afterEach(() => vi.clearAllMocks());

    it('does not start Sentry without a DSN', () => {
        const init = vi.mocked(Sentry.init);

        initSentry(undefined, 'development');

        expect(init).not.toHaveBeenCalled();
    });

    it('starts Sentry with scrubbing when a DSN is set', () => {
        const init = vi.mocked(Sentry.init);

        initSentry('https://key@o0.ingest.sentry.io/1', 'staging');

        expect(init).toHaveBeenCalledWith(
            expect.objectContaining({
                environment: 'staging',
                beforeSend: expect.any(Function),
            }),
        );
    });

    it('captureServerError never throws while Sentry is off', () => {
        expect(() =>
            captureServerError(new Error('boom'), 'rid-12345'),
        ).not.toThrow();
    });

    it('reads the request id from the response', () => {
        expect(requestIdOf({ getHeader: () => 'rid-12345' })).toBe('rid-12345');
        expect(requestIdOf({})).toBeUndefined();
        expect(requestIdOf({ getHeader: () => 5 })).toBeUndefined();
    });
});
