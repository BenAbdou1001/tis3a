import { Module } from '@nestjs/common';
import { UsersUserController } from '@modules/users/controllers/users.user.controller';
import { UsersHttpModule } from '@modules/users/users.http.module';

/** Scope `user`: a signed-in user (access token) is required; add @AppPermission for more. */
@Module({
    controllers: [UsersUserController],
    imports: [UsersHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpUserModule {}
