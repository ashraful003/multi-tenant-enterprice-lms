import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  AnswerPostDto,
  CreatePostDto,
  LikePostDto,
  answerPostSchema,
  createPostSchema,
  likePostSchema,
} from './community.dto';
import { CommunityService } from './community.service';

@ApiTags('Community')
@ApiBearerAuth()
@Controller('community/posts')
export class CommunityController {
  constructor(private readonly service: CommunityService) {}

  @Get()
  @ApiOperation({ summary: "My organization's community posts, newest first" })
  async list(@CurrentUser() user: AuthenticatedUser) {
    return {
      _message: 'Posts retrieved',
      ...(await this.service.list(user.id)),
    };
  }

  @Post()
  @ApiOperation({ summary: 'Ask a question or post an announcement' })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPostSchema)) dto: CreatePostDto,
  ) {
    return {
      _message: 'Post created',
      post: await this.service.create(user, dto),
    };
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Like or unlike a post' })
  async like(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(likePostSchema)) dto: LikePostDto,
  ) {
    return {
      _message: 'Post updated',
      post: await this.service.like(user.id, id, dto.liked),
    };
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Mark a question answered (its author or a trainer)',
  })
  async answer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body(new ZodValidationPipe(answerPostSchema)) dto: AnswerPostDto,
  ) {
    return {
      _message: 'Post updated',
      post: await this.service.setAnswered(user, id, dto),
    };
  }
}
