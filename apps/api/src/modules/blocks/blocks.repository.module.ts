import { Module } from '@nestjs/common';
import { BlocksRepository } from '@modules/blocks/repositories/blocks.repository';

@Module({
    controllers: [],
    providers: [BlocksRepository],
    exports: [BlocksRepository],
    imports: [],
})
export class BlocksRepositoryModule {}
