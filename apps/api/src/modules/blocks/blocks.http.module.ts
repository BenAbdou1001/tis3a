import { Module } from '@nestjs/common';
import { BlocksDomainModule } from '@modules/blocks/blocks.domain.module';
import { BlocksHttpService } from '@modules/blocks/services/blocks.http.service';

@Module({
    controllers: [],
    providers: [BlocksHttpService],
    exports: [BlocksHttpService],
    imports: [BlocksDomainModule],
})
export class BlocksHttpModule {}
