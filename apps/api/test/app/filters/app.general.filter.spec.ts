import { Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { AppGeneralFilter } from '@app/filters/app.general.filter';

vi.mock('@sentry/nestjs', () => ({
    withScope: vi.fn(),
    captureException: vi.fn(),
}));

describe('AppGeneralFilter', () => {
    it('answers 500 and never leaks the cause', () => {
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppGeneralFilter().catch(new Error('secret detail'), host);

        expect(status).toHaveBeenCalledWith(500);
        expect(JSON.stringify(json.mock.calls[0])).not.toContain(
            'secret detail',
        );
    });

    it('reports the error to Sentry with the request id', () => {
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        const capture = vi.mocked(Sentry.captureException);
        const setTag = vi.fn();
        vi.mocked(Sentry.withScope).mockImplementation(((
            callback: (scope: unknown) => void,
        ) => callback({ setTag })) as never);
        const status = vi.fn().mockReturnValue({ json: vi.fn() });
        const host = {
            switchToHttp: () => ({
                getResponse: () => ({ status, getHeader: () => 'rid-12345' }),
            }),
        } as unknown as ArgumentsHost;
        const error = new Error('boom');

        new AppGeneralFilter().catch(error, host);

        expect(capture).toHaveBeenCalledWith(error);
        expect(setTag).toHaveBeenCalledWith('request_id', 'rid-12345');
    });
});
