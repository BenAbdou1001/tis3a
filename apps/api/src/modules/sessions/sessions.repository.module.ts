import { Module } from '@nestjs/common';
import { SessionsRepository } from '@modules/sessions/repositories/sessions.repository';

@Module({
    controllers: [],
    providers: [SessionsRepository],
    exports: [SessionsRepository],
    imports: [],
})
export class SessionsRepositoryModule {}
