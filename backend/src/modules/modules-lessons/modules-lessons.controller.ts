import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UsePipes,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ModulesLessonsService } from './modules-lessons.service';
import {
  CreateModuleDto,
  createModuleSchema,
  UpdateModuleDto,
  updateModuleSchema,
  CreateLessonDto,
  createLessonSchema,
  UpdateLessonDto,
  updateLessonSchema,
  CreateMaterialDto,
  createMaterialSchema,
} from './modules-lessons.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Public, Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Modules & Lessons')
@Controller()
export class ModulesLessonsController {
  constructor(private readonly service: ModulesLessonsService) {}

  // Modules
  @Post('modules')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Create course module' })
  @UsePipes(new ZodValidationPipe(createModuleSchema))
  async createModule(@Body() dto: CreateModuleDto) {
    const mod = await this.service.createModule(dto);
    return { _message: 'Module created successfully', ...mod };
  }

  @Patch('modules/:id')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Update course module' })
  @UsePipes(new ZodValidationPipe(updateModuleSchema))
  async updateModule(@Param('id') id: string, @Body() dto: UpdateModuleDto) {
    const mod = await this.service.updateModule(id, dto);
    return { _message: 'Module updated successfully', ...mod };
  }

  @Delete('modules/:id')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Delete course module' })
  async deleteModule(@Param('id') id: string) {
    await this.service.deleteModule(id);
    return { _message: 'Module deleted successfully' };
  }

  // Lessons
  @Post('lessons')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Create a lesson in a module' })
  @UsePipes(new ZodValidationPipe(createLessonSchema))
  async createLesson(@Body() dto: CreateLessonDto) {
    const lesson = await this.service.createLesson(dto);
    return { _message: 'Lesson created successfully', ...lesson };
  }

  @Public()
  @Get('lessons/:id')
  @ApiOperation({ summary: 'Get lesson content (requires enrollment unless preview)' })
  async getLesson(
    @Param('id') id: string,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    const isStaff =
      user?.role === PlatformRole.TRAINER ||
      user?.role === PlatformRole.ORG_ADMIN ||
      user?.role === PlatformRole.PLATFORM_ADMIN;

    const lesson = await this.service.getLesson(id, user?.id, isStaff);
    return { _message: 'Lesson retrieved successfully', ...lesson };
  }

  @Patch('lessons/:id')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Update lesson content and media' })
  @UsePipes(new ZodValidationPipe(updateLessonSchema))
  async updateLesson(@Param('id') id: string, @Body() dto: UpdateLessonDto) {
    const lesson = await this.service.updateLesson(id, dto);
    return { _message: 'Lesson updated successfully', ...lesson };
  }

  @Delete('lessons/:id')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Delete lesson' })
  async deleteLesson(@Param('id') id: string) {
    await this.service.deleteLesson(id);
    return { _message: 'Lesson deleted successfully' };
  }

  // Materials
  @Post('materials')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Attach learning material (PDF/ZIP/document) to course or lesson' })
  @UsePipes(new ZodValidationPipe(createMaterialSchema))
  async createMaterial(@Body() dto: CreateMaterialDto) {
    const material = await this.service.createMaterial(dto);
    return { _message: 'Material attached successfully', ...material };
  }
}
