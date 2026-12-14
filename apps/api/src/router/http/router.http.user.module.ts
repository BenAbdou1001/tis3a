import { Module } from '@nestjs/common';
import { BlocksUserController } from '@modules/blocks/controllers/blocks.user.controller';
import { BlocksHttpModule } from '@modules/blocks/blocks.http.module';
import { LocationsUserController } from '@modules/locations/controllers/locations.user.controller';
import { LocationsHttpModule } from '@modules/locations/locations.http.module';
import { UsersUserController } from '@modules/users/controllers/users.user.controller';
import { UsersHttpModule } from '@modules/users/users.http.module';

/** Scope `user`: a signed-in user (access token) is required; add @AppPermission for more. */
@Module({
    controllers: [
        UsersUserController,
        LocationsUserController,
        BlocksUserController,
    ],
    imports: [UsersHttpModule, LocationsHttpModule, BlocksHttpModule],
    providers: [],
    exports: [],
})
export class RouterHttpUserModule {}
