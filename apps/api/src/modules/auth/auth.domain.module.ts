import { Module } from '@nestjs/common';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import { AuthRepositoryModule } from '@modules/auth/auth.repository.module';
import { AuthEmailUtil } from '@modules/auth/utils/auth.email.util';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [AuthDomain, AuthUtil, AuthEmailUtil],
    exports: [AuthDomain, AuthUtil],
    imports: [AuthRepositoryModule, UsersDomainModule],
})
export class AuthDomainModule {}
