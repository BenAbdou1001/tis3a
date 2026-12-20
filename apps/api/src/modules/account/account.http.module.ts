import { Module } from '@nestjs/common';
import { AccountDomainModule } from '@modules/account/account.domain.module';
import { AccountHttpService } from '@modules/account/services/account.http.service';
import { AuthDomainModule } from '@modules/auth/auth.domain.module';

@Module({
    controllers: [],
    providers: [AccountHttpService],
    exports: [AccountHttpService],
    imports: [AccountDomainModule, AuthDomainModule],
})
export class AccountHttpModule {}
