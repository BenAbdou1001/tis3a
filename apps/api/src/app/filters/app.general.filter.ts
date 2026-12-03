import { Catch, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AppUnknownException } from '@app/exceptions/app.unknown.exception';
import type { IAppErrorResponse } from '@app/interfaces/app.interface';
import {
    captureServerError,
    requestIdOf,
    withRequestId,
} from '@common/observability/utils/observability.sentry.util';

/** Fallback for anything no other filter caught. */
@Catch()
export class AppGeneralFilter implements ExceptionFilter {
    private readonly logger = new Logger(AppGeneralFilter.name);

    catch(error: unknown, host: ArgumentsHost): void {
        this.logger.error(error);
        const response = host.switchToHttp().getResponse<Response>();
        captureServerError(error, requestIdOf(response));
        const exception = new AppUnknownException(error);
        const body: IAppErrorResponse = {
            statusCode: exception.statusCode,
            statusCodeKey: exception.statusCodeKey,
            module: exception.module,
            message: exception.message,
            metadata: withRequestId(exception.metadata, response),
        };
        response.status(exception.httpStatus).json(body);
    }
}
