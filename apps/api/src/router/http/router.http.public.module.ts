import { Module } from '@nestjs/common';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import { HealthPublicController } from '@modules/health/controllers/health.public.controller';
import { HealthHttpModule } from '@modules/health/health.http.module';

/** Scope `public`: every route carries @AppPublic and the stricter `public` throttler. */
@Module({
    controllers: [HealthPublicController, AuthPublicController],
    imports: [HealthHttpModule, AuthHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
