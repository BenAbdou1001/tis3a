import { Global, Module } from '@nestjs/common';
import { DatabaseModule } from '@common/database/database.module';
import { EmailModule } from '@common/email/email.module';
import { PaginationModule } from '@common/pagination/pagination.module';
import { SecretModule } from '@common/secret/secret.module';
import { WorkerModule } from '@common/worker/worker.module';

@Global()
@Module({
    imports: [
        DatabaseModule,
        PaginationModule,
        SecretModule,
        WorkerModule,
        EmailModule,
    ],
    exports: [PaginationModule, SecretModule, WorkerModule, EmailModule],
})
export class CommonModule {}
