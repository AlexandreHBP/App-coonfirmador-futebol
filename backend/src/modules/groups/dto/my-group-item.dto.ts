import { ApiProperty } from '@nestjs/swagger';
import { MemberRole } from '../enums/member-role.enum';

export class NextMatchItemDto {
  @ApiProperty() id!: number;
  @ApiProperty() scheduledAt!: string;
  @ApiProperty({ enum: ['going', 'not_going'], nullable: true }) myStatus!:
    | 'going'
    | 'not_going'
    | null;
}

export class MyGroupItemResponseDto {
  @ApiProperty() id!: number;
  @ApiProperty() name!: string;
  @ApiProperty() timezone!: string;
  @ApiProperty({ enum: MemberRole }) myRole!: MemberRole;
  @ApiProperty() memberCount!: number;
  @ApiProperty({ type: NextMatchItemDto, nullable: true })
  nextMatch!: NextMatchItemDto | null;
}
