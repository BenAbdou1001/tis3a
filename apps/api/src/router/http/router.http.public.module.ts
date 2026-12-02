import { Module } from '@nestjs/common';

/** Scope `public`: every route carries @AppPublic and the stricter `public` throttler. */
@Module({
    controllers: [],
    imports: [],
    providers: [],
    exports: [],
})
export class RouterHttpPublicModule {}
