import { Module } from '@nestjs/common';
import { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { BlocksRepositoryModule } from '@modules/blocks/blocks.repository.module';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';

@Module({
    controllers: [],
    providers: [BlocksDomain, BlocksUtil],
    exports: [BlocksDomain, BlocksUtil],
    imports: [BlocksRepositoryModule],
})
export class BlocksDomainModule {}
