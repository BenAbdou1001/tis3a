import { Module } from '@nestjs/common';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { SessionsHttpService } from '@modules/sessions/services/sessions.http.service';

@Module({
    controllers: [],
    providers: [SessionsHttpService],
    exports: [SessionsHttpService],
    imports: [SessionsDomainModule],
})
export class SessionsHttpModule {}
