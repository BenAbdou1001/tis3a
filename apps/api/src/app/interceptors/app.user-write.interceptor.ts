import { Injectable } from '@nestjs/common';
import type {
    CallHandler,
    ExecutionContext,
    NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { finalize } from 'rxjs';
import type { IAppRequest } from '@app/interfaces/app.interface';
import { CacheService } from '@common/cache/services/cache.service';

const ReadMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Any request of a signed-in user that may write (not GET, HEAD or OPTIONS) clears the user's cached values once it
 * ends, failed or not, before the response is sent: the next read is fresh.
 */
@Injectable()
export class AppUserWriteInterceptor implements NestInterceptor {
    constructor(private readonly cacheService: CacheService) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler,
    ): Observable<unknown> {
        const request = context.switchToHttp().getRequest<IAppRequest>();
        if (ReadMethods.has(request.method.toUpperCase())) {
            return next.handle();
        }

        return next.handle().pipe(
            finalize(() => {
                if (request.user) {
                    this.cacheService.clearUser(request.user.id);
                }
            }),
        );
    }
}
