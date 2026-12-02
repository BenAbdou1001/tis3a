import { Module } from '@nestjs/common';

/** Scope `user`: a signed-in user (access token) is required; add @AppPermission for more. */
@Module({
    controllers: [],
    imports: [],
    providers: [],
    exports: [],
})
export class RouterHttpUserModule {}
