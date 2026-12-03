import { Module } from '@nestjs/common';
import { HealthPublicController } from '@modules/health/controllers/health.public.controller';
import { HealthHttpModule } from '@modules/health/health.http.module';

/** Scope `public`: every route carries @AppPublic and the stricter `public` throttler. */
@Module({
    controllers: [HealthPublicController],
    imports: [HealthHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
