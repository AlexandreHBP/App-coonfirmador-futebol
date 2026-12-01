/**
 * Creates a single game (no recurrence). Fills deadline/reminder defaults from the group,
 * validates the time order and allows only one 'scheduled' match per group (409).
 */
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import dayjs from '@/common/utils/dayjs';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '@/modules/groups/entities/group.entity';
import { CreateMatchDto } from '../dto/create-match.dto';
import { MatchResponseDto } from '../dto/match-response.dto';
import { Match } from '../entities/match.entity';
import { MatchStatus } from '../enums/match-status.enum';
import {
  assertTimesOrder,
  computeDefaultTimes,
  MatchTimes,
} from './match-times.helper';
import { CreateMatch } from './interfaces';

@Injectable()
export class CreateMatchUseCase implements CreateMatch {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async createMatch(
    ctx: GroupMembershipContext,
    dto: CreateMatchDto,
  ): Promise<MatchResponseDto> {
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');

    const now = dayjs.utc();
    const scheduledAt = dayjs.utc(dto.scheduledAt);
    if (!scheduledAt.isAfter(now)) {
      throw new BadRequestException('O horário do jogo deve estar no futuro');
    }
    const times = this.resolveTimes(group, dto, scheduledAt, now);
    assertTimesOrder(times);

    const active = await this.matchRepository.exist({
      where: { groupId: ctx.groupId, status: MatchStatus.SCHEDULED },
    });
    if (active)
      throw new ConflictException('Já existe um jogo ativo neste grupo');

    try {
      const match = await this.matchRepository.save(
        this.matchRepository.create({
          groupId: ctx.groupId,
          createdByUserId: ctx.userId,
          ...times,
          reminderSentAt: null,
          location: dto.location?.trim() || group.defaultLocation || null,
          status: MatchStatus.SCHEDULED,
        }),
      );
      return MatchResponseDto.from(match, group.timezone, ctx.role);
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('Já existe um jogo ativo neste grupo');
      }
      throw error;
    }
  }

  private resolveTimes(
    group: Group,
    dto: CreateMatchDto,
    scheduledAt: dayjs.Dayjs,
    now: dayjs.Dayjs,
  ): MatchTimes {
    const defaults = computeDefaultTimes(
      scheduledAt,
      group.defaultDeadlineMinutes,
      group.defaultReminderMinutes,
      now,
    );
    const responseDeadlineAt = dto.responseDeadlineAt
      ? dayjs.utc(dto.responseDeadlineAt).toDate()
      : defaults.responseDeadlineAt;
    let reminderAt = defaults.reminderAt;
    if (dto.reminderAt === null) reminderAt = null;
    else if (dto.reminderAt) reminderAt = dayjs.utc(dto.reminderAt).toDate();
    if (reminderAt && !dayjs.utc(reminderAt).isAfter(now)) reminderAt = null;
    return {
      scheduledAt: defaults.scheduledAt,
      responseDeadlineAt,
      reminderAt,
    };
  }
}
