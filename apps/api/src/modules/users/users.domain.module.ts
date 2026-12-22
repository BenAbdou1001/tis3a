import { Module } from '@nestjs/common';
import { UsersAvatarDomain } from '@modules/users/domains/users.avatar.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersRepositoryModule } from '@modules/users/users.repository.module';
import { UsersUtil } from '@modules/users/utils/users.util';

@Module({
    controllers: [],
    providers: [UsersDomain, UsersAvatarDomain, UsersUtil],
    exports: [UsersDomain, UsersAvatarDomain, UsersUtil],
    imports: [UsersRepositoryModule],
})
export class UsersDomainModule {}
