import { Module } from '@nestjs/common';
import { HealthDomain } from '@modules/health/domains/health.domain';
import { HealthRepositoryModule } from '@modules/health/health.repository.module';

@Module({
    controllers: [],
    providers: [HealthDomain],
    exports: [HealthDomain],
    imports: [HealthRepositoryModule],
})
export class HealthDomainModule {}
