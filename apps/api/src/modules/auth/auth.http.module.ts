import { Module } from '@nestjs/common';
import { AuthDomainModule } from '@modules/auth/auth.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

@Module({
    controllers: [],
    providers: [AuthHttpService],
    exports: [AuthHttpService],
    imports: [AuthDomainModule, UsersDomainModule],
})
export class AuthHttpModule {}
