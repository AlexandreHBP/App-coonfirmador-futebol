/** Admin list: every active member with their answer (or 'pending'), including phones. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { AttendanceAdminItemResponseDto } from '../dto/match-summary-response.dto';
import { Attendance } from '../entities/attendance.entity';
import { Match } from '../entities/match.entity';
import { loadGroupMatch } from '../helpers/match-access';
import { ListMatchAttendances } from './interfaces';

@Injectable()
export class ListMatchAttendancesUseCase implements ListMatchAttendances {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
  ) {}

  async listMatchAttendances(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<AttendanceAdminItemResponseDto[]> {
    await loadGroupMatch(this.matchRepository, ctx.groupId, matchId);
    const members = await this.memberRepository.find({
      where: { groupId: ctx.groupId },
      relations: { user: true },
      order: { createdAt: 'ASC' },
    });
    const answers = await this.attendanceRepository.find({
      where: { matchId, userId: In(members.map((m) => m.userId)) },
    });
    return members.map((m) => {
      const a = answers.find((x) => x.userId === m.userId);
      return {
        userId: m.userId,
        name: m.user!.name,
        phone: m.user!.phone,
        status: a ? a.status : 'pending',
        guestsCount: a?.guestsCount ?? 0,
        goalkeeperSlot: (a?.goalkeeperSlot as 1 | 2 | null) ?? null,
      };
    });
  }
}
