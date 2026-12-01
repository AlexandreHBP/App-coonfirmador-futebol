import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { Attendance } from './entities/attendance.entity';
import { Match } from './entities/match.entity';
import { MatchesController } from './matches.controller';
import { AdminSetAttendanceUseCase } from './use-cases/admin-set-attendance.usecase';
import { BuildMatchSummaryUseCase } from './use-cases/build-match-summary.usecase';
import { CancelMatchUseCase } from './use-cases/cancel-match.usecase';
import { ClaimGoalkeeperSlotUseCase } from './use-cases/claim-goalkeeper-slot.usecase';
import { CreateMatchUseCase } from './use-cases/create-match.usecase';
import { FinishMatchUseCase } from './use-cases/finish-match.usecase';
import { GetCurrentMatchUseCase } from './use-cases/get-current-match.usecase';
import { GetMatchSummaryUseCase } from './use-cases/get-match-summary.usecase';
import { ListMatchAttendancesUseCase } from './use-cases/list-match-attendances.usecase';
import { ListMatchesUseCase } from './use-cases/list-matches.usecase';
import { ReleaseGoalkeeperSlotUseCase } from './use-cases/release-goalkeeper-slot.usecase';
import { UpdateMatchUseCase } from './use-cases/update-match.usecase';
import { UpsertMyAttendanceUseCase } from './use-cases/upsert-my-attendance.usecase';

@Module({
  imports: [
    TypeOrmModule.forFeature([Match, Attendance, Group, GroupMember]),
    NotificationsModule,
  ],
  controllers: [MatchesController],
  providers: [
    CreateMatchUseCase,
    UpdateMatchUseCase,
    FinishMatchUseCase,
    CancelMatchUseCase,
    GetCurrentMatchUseCase,
    GetMatchSummaryUseCase,
    ListMatchesUseCase,
    BuildMatchSummaryUseCase,
    UpsertMyAttendanceUseCase,
    AdminSetAttendanceUseCase,
    ClaimGoalkeeperSlotUseCase,
    ReleaseGoalkeeperSlotUseCase,
    ListMatchAttendancesUseCase,
  ],
})
export class MatchesModule {}
