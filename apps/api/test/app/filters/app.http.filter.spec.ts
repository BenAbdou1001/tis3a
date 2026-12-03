import type { ArgumentsHost } from '@nestjs/common';
import { NotFoundException } from '@nestjs/common';
import { AppHttpFilter } from '@app/filters/app.http.filter';

describe('AppHttpFilter', () => {
    it('keeps the framework status and wraps it in the error envelope', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppHttpFilter().catch(new NotFoundException('Cannot GET /x'), host);

        expect(status).toHaveBeenCalledWith(404);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({ statusCodeKey: 'http', module: 'app' }),
        );
    });

    it('puts the request id in metadata.requestId', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const response = { status, getHeader: () => 'req-12345678' };
        const host = {
            switchToHttp: () => ({ getResponse: () => response }),
        } as unknown as ArgumentsHost;

        new AppHttpFilter().catch(new NotFoundException(), host);

        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                metadata: { requestId: 'req-12345678' },
            }),
        );
    });
});
