import {
  Controller,
  Get,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TrainersService } from './trainers.service';
import { CurrentUser, AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles, Public } from '../../common/decorators/roles.decorator';
import { PlatformRole } from '../../common/constants/roles.enum';

@ApiTags('Trainer & Instructor Studio')
@ApiBearerAuth()
@Controller('trainers')
export class TrainersController {
  constructor(private readonly trainersService: TrainersService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all platform trainers and instructors' })
  async listTrainers() {
    return this.trainersService.listAllTrainers();
  }

  @Roles(PlatformRole.TRAINER, PlatformRole.PLATFORM_ADMIN)
  @Get('dashboard')
  @ApiOperation({ summary: 'Get Trainer Studio dashboard overview, stats, and pending grading tasks' })
  async getDashboard(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.trainersService.getStudioDashboard(user.id);
    return { _message: 'Trainer dashboard retrieved', ...data };
  }

  @Get('courses')
  @ApiOperation({ summary: 'Get courses authored by the current instructor' })
  async getCourses(@CurrentUser() user: AuthenticatedUser) {
    const courses = await this.trainersService.getTrainerCourses(user.id);
    return { _message: 'Trainer courses retrieved', items: courses };
  }
}
