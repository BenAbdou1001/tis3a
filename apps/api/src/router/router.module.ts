import { Module } from '@nestjs/common';
import { RouterHttpPublicModule } from '@router/http/router.http.public.module';
import { RouterHttpUserModule } from '@router/http/router.http.user.module';

/** Scopes are access levels, not URL prefixes: controllers own their path under /v1. */
@Module({
    imports: [RouterHttpPublicModule, RouterHttpUserModule],
})
export class RouterModule {}
