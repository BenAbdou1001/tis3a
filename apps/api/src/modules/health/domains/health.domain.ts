import { Injectable } from '@nestjs/common';
import { HealthNotReadyException } from '@modules/health/exceptions/health.not-ready.exception';
import { HealthRepository } from '@modules/health/repositories/health.repository';

@Injectable()
export class HealthDomain {
    constructor(private readonly healthRepository: HealthRepository) {}

    async assertReady(): Promise<void> {
        try {
            await this.healthRepository.ping();
        } catch (error) {
            throw new HealthNotReadyException(error);
        }
    }
}
