import { Controller, Get, Res } from '@nestjs/common';
import { AppPublic } from '@app/decorators/app.decorator';
import { ApiJpegResponse } from '@app/decorators/app.swagger.decorator';
import { Param } from '@common/request/decorators/request.decorator';
import { UsersAvatarKeyRequestSchema } from '@modules/users/dtos/request/users.avatar-key.request.dto';
import type { UsersAvatarKeyRequestDto } from '@modules/users/dtos/request/users.avatar-key.request.dto';
import type { IUsersImageWriter } from '@modules/users/interfaces/users.interface';
import { UsersHttpService } from '@modules/users/services/users.http.service';

@Controller({ version: '1', path: '/avatars' })
export class UsersPublicController {
    constructor(private readonly usersHttpService: UsersHttpService) {}

    @Get('/:key.jpg')
    @ApiJpegResponse(
        'A profile picture by its link; a replaced or removed one: 404 users.notFound',
    )
    @AppPublic({
        reason: 'An <img> sends no token; the random key, only given to its owner in GET /v1/me, is what opens it',
    })
    async avatar(
        @Param({ schema: UsersAvatarKeyRequestSchema })
        params: UsersAvatarKeyRequestDto,
        @Res() response: IUsersImageWriter,
    ): Promise<void> {
        const jpeg = await this.usersHttpService.avatar(params.key);
        response.setHeader('Content-Type', 'image/jpeg');
        // The bytes come from the user: never let a browser read them as anything else.
        response.setHeader('X-Content-Type-Options', 'nosniff');
        // A new picture gets a new link, so this one never changes.
        response.setHeader(
            'Cache-Control',
            'private, max-age=31536000, immutable',
        );
        response.send(jpeg);
    }
}
