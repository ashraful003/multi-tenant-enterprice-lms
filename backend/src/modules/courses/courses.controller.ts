import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UsePipes,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import {
  CreateCourseDto,
  createCourseSchema,
  UpdateCourseDto,
  updateCourseSchema,
  QueryCoursesDto,
  queryCoursesSchema,
  CreateCategoryDto,
  createCategorySchema,
} from './courses.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { Public, Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';
import { TenantGuard } from '../../common/guards/tenant.guard';

@ApiTags('Courses & Catalog')
@UseGuards(TenantGuard)
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List all course categories' })
  async listCategories(@Query('catalogue') catalogue?: string) {
    const categories = await this.coursesService.listCategories(catalogue);
    return { _message: 'Categories retrieved successfully', items: categories };
  }

  @Post('categories')
  @ApiBearerAuth()
  @Roles(PlatformRole.PLATFORM_ADMIN, PlatformRole.ORG_ADMIN)
  @ApiOperation({ summary: 'Create course category' })
  @UsePipes(new ZodValidationPipe(createCategorySchema))
  async createCategory(@Body() dto: CreateCategoryDto) {
    const category = await this.coursesService.createCategory(dto);
    return { _message: 'Category created successfully', ...category };
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List and search published courses with filters and pagination' })
  @UsePipes(new ZodValidationPipe(queryCoursesSchema))
  async listCourses(
    @Query() query: QueryCoursesDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    const isStaff =
      user?.role === PlatformRole.TRAINER ||
      user?.role === PlatformRole.ORG_ADMIN ||
      user?.role === PlatformRole.PLATFORM_ADMIN;

    return this.coursesService.listCourses(query, user?.organizationId, isStaff, !!user);
  }

  @Public()
  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get course curriculum and details by ID or slug' })
  async getCourse(
    @Param('idOrSlug') idOrSlug: string,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    const course = await this.coursesService.getCourseByIdOrSlug(
      idOrSlug,
      user?.organizationId,
    );
    return { _message: 'Course retrieved successfully', ...course };
  }

  @Post()
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Create a new course in draft state' })
  @UsePipes(new ZodValidationPipe(createCourseSchema))
  async createCourse(
    @Body() dto: CreateCourseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const course = await this.coursesService.createCourse(
      dto,
      user.id,
      user.organizationId,
    );
    return { _message: 'Course created successfully', ...course };
  }

  @Patch(':id')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Update course details' })
  @UsePipes(new ZodValidationPipe(updateCourseSchema))
  async updateCourse(
    @Param('id') id: string,
    @Body() dto: UpdateCourseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const course = await this.coursesService.updateCourse(
      id,
      dto,
      user.id,
      user.isSuperAdmin,
    );
    return { _message: 'Course updated successfully', ...course };
  }

  @Post(':id/publish')
  @ApiBearerAuth()
  @Roles(PlatformRole.TRAINER, PlatformRole.ORG_ADMIN, PlatformRole.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Publish course to make it available to learners' })
  async publishCourse(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const published = await this.coursesService.publishCourse(
      id,
      user.id,
      user.isSuperAdmin,
    );
    return { _message: 'Course published successfully', ...published };
  }
}
