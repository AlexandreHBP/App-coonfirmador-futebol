import { ApiProperty } from '@nestjs/swagger';
import { AttendanceStatus } from '../enums/attendance-status.enum';
import { MatchResponseDto } from './match-response.dto';

export class TotalsDto {
  @ApiProperty() confirmed!: number;
  @ApiProperty() fieldPlayers!: number;
  @ApiProperty() goalkeepers!: number;
  @ApiProperty() guests!: number;
  @ApiProperty() totalPresent!: number;
  @ApiProperty() notGoing!: number;
  @ApiProperty() pending!: number;
}

export class VoteItemDto {
  @ApiProperty() userId!: number;
  @ApiProperty() name!: string;
  @ApiProperty() guestsCount!: number;
}

export class GoalkeeperSlotDto {
  @ApiProperty({ enum: [1, 2] }) slot!: 1 | 2;
  @ApiProperty({ nullable: true }) user!: { id: number; name: string } | null;
}

export class VotesDto {
  @ApiProperty({ type: [VoteItemDto] }) going!: VoteItemDto[];
  @ApiProperty({ type: [VoteItemDto] }) goalkeeper1!: VoteItemDto[];
  @ApiProperty({ type: [VoteItemDto] }) goalkeeper2!: VoteItemDto[];
  @ApiProperty({ type: [VoteItemDto] }) notGoing!: VoteItemDto[];
}

export class MyAttendanceDto {
  @ApiProperty({ enum: AttendanceStatus }) status!: AttendanceStatus;
  @ApiProperty() guestsCount!: number;
  @ApiProperty({ nullable: true }) goalkeeperSlot!: number | null;
}

export class MatchSummaryResponseDto {
  @ApiProperty({ type: MatchResponseDto, nullable: true })
  match!: MatchResponseDto | null;
  @ApiProperty({ type: TotalsDto }) totals!: TotalsDto;
  @ApiProperty({ type: [GoalkeeperSlotDto] })
  goalkeeperSlots!: GoalkeeperSlotDto[];
  @ApiProperty({ type: VotesDto }) votes!: VotesDto;
  @ApiProperty({ type: MyAttendanceDto, nullable: true })
  myAttendance!: MyAttendanceDto | null;
  @ApiProperty({ enum: ['admin', 'player'] }) myRole!: 'admin' | 'player';
}

export class AttendanceAdminItemResponseDto {
  @ApiProperty() userId!: number;
  @ApiProperty() name!: string;
  @ApiProperty() phone!: string;
  @ApiProperty({ enum: ['going', 'not_going', 'pending'] }) status!:
    | 'going'
    | 'not_going'
    | 'pending';
  @ApiProperty() guestsCount!: number;
  @ApiProperty({ nullable: true }) goalkeeperSlot!: 1 | 2 | null;
}
