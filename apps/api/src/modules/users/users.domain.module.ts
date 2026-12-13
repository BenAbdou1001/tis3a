import { Module } from '@nestjs/common';
import { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersRepositoryModule } from '@modules/users/users.repository.module';
import { UsersUtil } from '@modules/users/utils/users.util';

@Module({
    controllers: [],
    providers: [UsersDomain, UsersUtil],
    exports: [UsersDomain, UsersUtil],
    imports: [UsersRepositoryModule],
})
export class UsersDomainModule {}
