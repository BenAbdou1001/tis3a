import { Module } from '@nestjs/common';
import { HealthRepository } from '@modules/health/repositories/health.repository';

@Module({
    controllers: [],
    providers: [HealthRepository],
    exports: [HealthRepository],
    imports: [],
})
export class HealthRepositoryModule {}
