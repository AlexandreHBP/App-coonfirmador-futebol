/**
 * Builds the MatchSummary (totals, goalkeeper slots, votes, my answer).
 * Only ACTIVE members count; pending = active members without an answer.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { MatchResponseDto } from '../dto/match-response.dto';
import {
  GoalkeeperSlotDto,
  MatchSummaryResponseDto,
  VoteItemDto,
} from '../dto/match-summary-response.dto';
import { Attendance } from '../entities/attendance.entity';
import { Match } from '../entities/match.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';
import { BuildMatchSummary } from './interfaces';

@Injectable()
export class BuildMatchSummaryUseCase implements BuildMatchSummary {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async buildMatchSummary(
    ctx: GroupMembershipContext,
    match: Match | null,
  ): Promise<MatchSummaryResponseDto> {
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');
    if (!match) return this.empty(ctx);

    const [rows, memberCount] = await Promise.all([
      this.attendanceRepository
        .createQueryBuilder('a')
        .innerJoinAndSelect('a.user', 'u')
        .innerJoin(
          GroupMember,
          'gm',
          'gm.user_id = a.user_id AND gm.group_id = :groupId AND gm.deleted_at IS NULL',
          { groupId: match.groupId },
        )
        .where('a.match_id = :matchId', { matchId: match.id })
        .orderBy('a.updated_at', 'ASC')
        .getMany(),
      this.memberRepository.count({ where: { groupId: match.groupId } }),
    ]);

    const toVote = (a: Attendance): VoteItemDto => ({
      userId: a.userId,
      name: a.user!.name,
      guestsCount: a.guestsCount,
    });
    const going = rows.filter((a) => a.status === AttendanceStatus.GOING);
    const keepers = going.filter((a) => a.goalkeeperSlot);
    const guests = going.reduce((sum, a) => sum + a.guestsCount, 0);
    const slotUser = (slot: 1 | 2): GoalkeeperSlotDto => {
      const holder = keepers.find((a) => a.goalkeeperSlot === slot);
      return {
        slot,
        user: holder ? { id: holder.userId, name: holder.user!.name } : null,
      };
    };
    const mine = rows.find((a) => a.userId === ctx.userId);

    return {
      match: MatchResponseDto.from(match, group.timezone, ctx.role),
      totals: {
        confirmed: going.length,
        fieldPlayers: going.length - keepers.length,
        goalkeepers: keepers.length,
        guests,
        totalPresent: going.length + guests,
        notGoing: rows.length - going.length,
        pending: Math.max(memberCount - rows.length, 0),
      },
      goalkeeperSlots: [slotUser(1), slotUser(2)],
      votes: {
        going: going.filter((a) => !a.goalkeeperSlot).map(toVote),
        goalkeeper1: keepers.filter((a) => a.goalkeeperSlot === 1).map(toVote),
        goalkeeper2: keepers.filter((a) => a.goalkeeperSlot === 2).map(toVote),
        notGoing: rows
          .filter((a) => a.status === AttendanceStatus.NOT_GOING)
          .map(toVote),
      },
      myAttendance: mine
        ? {
            status: mine.status,
            guestsCount: mine.guestsCount,
            goalkeeperSlot: mine.goalkeeperSlot,
          }
        : null,
      myRole: ctx.role,
    };
  }

  private empty(ctx: GroupMembershipContext): MatchSummaryResponseDto {
    return {
      match: null,
      totals: {
        confirmed: 0,
        fieldPlayers: 0,
        goalkeepers: 0,
        guests: 0,
        totalPresent: 0,
        notGoing: 0,
        pending: 0,
      },
      goalkeeperSlots: [
        { slot: 1, user: null },
        { slot: 2, user: null },
      ],
      votes: { going: [], goalkeeper1: [], goalkeeper2: [], notGoing: [] },
      myAttendance: null,
      myRole: ctx.role,
    };
  }
}
