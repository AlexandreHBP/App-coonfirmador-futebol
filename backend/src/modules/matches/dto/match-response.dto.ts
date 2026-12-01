import { ApiProperty } from '@nestjs/swagger';
import dayjs from '@/common/utils/dayjs';
import { MemberRoleValue } from '@/common/types/group-membership-context';
import { Match } from '../entities/match.entity';
import { MatchStatus } from '../enums/match-status.enum';
import { canAdminChange, canChangeAs } from '../helpers/match-access';

export class MatchResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() groupId!: number;
  @ApiProperty({ example: '2026-12-10T23:30:00.000Z' }) scheduledAt!: string;
  @ApiProperty() responseDeadlineAt!: string;
  @ApiProperty({ nullable: true }) reminderAt!: string | null;
  @ApiProperty({ nullable: true }) location!: string | null;
  @ApiProperty({ enum: MatchStatus }) status!: MatchStatus;
  @ApiProperty({ example: 'America/Sao_Paulo' }) timezone!: string;
  @ApiProperty({
    description: 'O solicitante ainda pode alterar a própria resposta',
  })
  canPlayerChange!: boolean;
  @ApiProperty({
    description: 'Administrador ainda pode ajustar (antes do horário do jogo)',
  })
  canAdminChange!: boolean;

  static from(
    match: Match,
    timezone: string,
    role: MemberRoleValue,
  ): MatchResponseDto {
    const now = dayjs.utc();
    return {
      id: match.id,
      groupId: match.groupId,
      scheduledAt: dayjs.utc(match.scheduledAt).toISOString(),
      responseDeadlineAt: dayjs.utc(match.responseDeadlineAt).toISOString(),
      reminderAt: match.reminderAt
        ? dayjs.utc(match.reminderAt).toISOString()
        : null,
      location: match.location,
      status: match.status,
      timezone,
      canPlayerChange: canChangeAs(match, role, now),
      canAdminChange: canAdminChange(match, now),
    };
  }
}
