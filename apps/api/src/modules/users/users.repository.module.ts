import { Module } from '@nestjs/common';
import { UsersRepository } from '@modules/users/repositories/users.repository';

@Module({
    controllers: [],
    providers: [UsersRepository],
    exports: [UsersRepository],
    imports: [],
})
export class UsersRepositoryModule {}
