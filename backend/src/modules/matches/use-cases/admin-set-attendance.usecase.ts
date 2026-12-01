/**
 * Admin sets the answer of any ACTIVE member of the group until kickoff (audit in
 * updated_by_user_id). goalkeeperSlot: omitted = keep, null = release, 1|2 = assign.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { AdminSetAttendanceDto } from '../dto/attendance.dto';
import { MatchSummaryResponseDto } from '../dto/match-summary-response.dto';
import { Attendance } from '../entities/attendance.entity';
import { Match } from '../entities/match.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';
import { assertCanChange, loadGroupMatch } from '../helpers/match-access';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';
import { saveGoalkeeperSlot } from './goalkeeper-slot.helper';
import { AdminSetAttendance } from './interfaces';

@Injectable()
export class AdminSetAttendanceUseCase implements AdminSetAttendance {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    private readonly buildSummary: BuildMatchSummaryUseCase,
  ) {}

  async adminSetAttendance(
    ctx: GroupMembershipContext,
    matchId: number,
    targetUserId: number,
    dto: AdminSetAttendanceDto,
  ): Promise<MatchSummaryResponseDto> {
    const match = await loadGroupMatch(
      this.matchRepository,
      ctx.groupId,
      matchId,
    );
    assertCanChange(match, 'admin');
    const isMember = await this.memberRepository.exist({
      where: { groupId: ctx.groupId, userId: targetUserId },
    });
    if (!isMember) throw new NotFoundException('Membro não encontrado');

    const going = dto.status === AttendanceStatus.GOING;
    if (going && dto.goalkeeperSlot) {
      await saveGoalkeeperSlot(
        this.attendanceRepository,
        matchId,
        targetUserId,
        dto.goalkeeperSlot,
        ctx.userId,
        dto.guestsCount,
      );
    } else {
      await this.attendanceRepository.upsert(
        {
          matchId,
          userId: targetUserId,
          status: dto.status,
          guestsCount: going ? dto.guestsCount : 0,
          updatedByUserId: ctx.userId,
          ...(!going || dto.goalkeeperSlot === null
            ? { goalkeeperSlot: null }
            : {}),
        },
        ['matchId', 'userId'],
      );
    }
    return this.buildSummary.buildMatchSummary(ctx, match);
  }
}
