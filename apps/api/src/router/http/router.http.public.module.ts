import { Module } from '@nestjs/common';
import { AuthPublicController } from '@modules/auth/controllers/auth.public.controller';
import { AuthHttpModule } from '@modules/auth/auth.http.module';
import { ClosesHttpModule } from '@modules/closes/closes.http.module';
import { ClosesPublicController } from '@modules/closes/controllers/closes.public.controller';
import { HealthPublicController } from '@modules/health/controllers/health.public.controller';
import { HealthHttpModule } from '@modules/health/health.http.module';
import { SessionsPublicController } from '@modules/sessions/controllers/sessions.public.controller';
import { SessionsHttpModule } from '@modules/sessions/sessions.http.module';
import { UsersPublicController } from '@modules/users/controllers/users.public.controller';
import { UsersHttpModule } from '@modules/users/users.http.module';

/** Scope `public`: every route carries @AppPublic and the stricter `public` throttler. */
@Module({
    controllers: [
        HealthPublicController,
        AuthPublicController,
        SessionsPublicController,
        ClosesPublicController,
        UsersPublicController,
    ],
    imports: [
        HealthHttpModule,
        AuthHttpModule,
        SessionsHttpModule,
        ClosesHttpModule,
        UsersHttpModule,
    ],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
