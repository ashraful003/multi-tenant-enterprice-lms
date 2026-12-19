import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { GradingAlertsService } from './grading-alerts.service';
import { GradingService } from './grading.service';
import { QuizAttemptService } from './quiz-attempt.service';
import { QuizAuthoringService } from './quiz-authoring.service';
import { LearnerQuizController, TrainerQuizController } from './quiz.controllers';

@Module({
  imports: [NotificationsModule],
  controllers: [LearnerQuizController, TrainerQuizController],
  providers: [QuizAttemptService, QuizAuthoringService, GradingService, GradingAlertsService],
  exports: [GradingAlertsService],
})
export class QuizModule {}
