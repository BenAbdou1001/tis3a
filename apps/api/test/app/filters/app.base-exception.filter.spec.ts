import type { ArgumentsHost } from '@nestjs/common';
import { AppBaseExceptionFilter } from '@app/filters/app.base-exception.filter';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';

describe('AppBaseExceptionFilter', () => {
    it('maps a typed exception to its HTTP status and error envelope', () => {
        const json = vi.fn();
        const status = vi.fn().mockReturnValue({ json });
        const host = {
            switchToHttp: () => ({ getResponse: () => ({ status }) }),
        } as unknown as ArgumentsHost;

        new AppBaseExceptionFilter().catch(new AppForbiddenException(), host);

        expect(status).toHaveBeenCalledWith(403);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                statusCode: 50003,
                statusCodeKey: 'forbidden',
                module: 'app',
            }),
        );
    });
});
