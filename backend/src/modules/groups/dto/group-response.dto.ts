import { ApiProperty } from '@nestjs/swagger';
import { Group } from '../entities/group.entity';
import { MemberRole } from '../enums/member-role.enum';

export class GroupResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() name!: string;
  @ApiProperty({ example: 'America/Sao_Paulo' }) timezone!: string;
  @ApiProperty({ nullable: true }) defaultLocation!: string | null;
  @ApiProperty({ example: 120 }) defaultDeadlineMinutes!: number;
  @ApiProperty({ example: 180 }) defaultReminderMinutes!: number;
  @ApiProperty() inviteEnabled!: boolean;
  @ApiProperty() memberCount!: number;
  @ApiProperty({ enum: MemberRole }) myRole!: MemberRole;

  static from(
    group: Group,
    myRole: MemberRole,
    memberCount: number,
  ): GroupResponseDto {
    return {
      id: group.id,
      name: group.name,
      timezone: group.timezone,
      defaultLocation: group.defaultLocation,
      defaultDeadlineMinutes: group.defaultDeadlineMinutes,
      defaultReminderMinutes: group.defaultReminderMinutes,
      inviteEnabled: !!group.inviteCodeHash,
      memberCount,
      myRole,
    };
  }
}
