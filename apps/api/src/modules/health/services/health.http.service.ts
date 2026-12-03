import { Injectable } from '@nestjs/common';
import { HealthDomain } from '@modules/health/domains/health.domain';
import type { HealthDto } from '@modules/health/dtos/health.dto';

@Injectable()
export class HealthHttpService {
    constructor(private readonly healthDomain: HealthDomain) {}

    live(): HealthDto {
        return { status: 'ok' };
    }

    async ready(): Promise<HealthDto> {
        await this.healthDomain.assertReady();

        return { status: 'ok' };
    }
}
