import { Module } from '@nestjs/common';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import { HealthPublicController } from '@modules/health/controllers/health.public.controller';
import { HealthHttpModule } from '@modules/health/health.http.module';
import { SessionsPublicController } from '@modules/sessions/controllers/sessions.public.controller';
import { SessionsHttpModule } from '@modules/sessions/sessions.http.module';

/** Scope `public`: every route carries @AppPublic and the stricter `public` throttler. */
@Module({
    controllers: [
        HealthPublicController,
        AuthPublicController,
        SessionsPublicController,
    ],
    imports: [HealthHttpModule, AuthHttpModule, SessionsHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
