import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { AppPublic } from '@app/decorators/app.decorator';
import type { HealthDto } from '@modules/health/dtos/health.dto';
import { HealthHttpService } from '@modules/health/services/health.http.service';

@Controller({ version: '1' })
@SkipThrottle({ default: true, public: true })
export class HealthPublicController {
    constructor(private readonly healthHttpService: HealthHttpService) {}

    @Get('/healthz')
    @AppPublic({ reason: 'Liveness probe for the load balancer' })
    live(): HealthDto {
        return this.healthHttpService.live();
    }

    @Get('/readyz')
    @AppPublic({ reason: 'Readiness probe for the load balancer' })
    async ready(): Promise<HealthDto> {
        return this.healthHttpService.ready();
    }
}
