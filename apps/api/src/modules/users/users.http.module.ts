import { Module } from '@nestjs/common';
import { UsersHttpService } from '@modules/users/services/users.http.service';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [UsersHttpService],
    exports: [UsersHttpService],
    imports: [UsersDomainModule],
})
export class UsersHttpModule {}
