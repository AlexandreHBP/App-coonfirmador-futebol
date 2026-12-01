import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { AttendanceStatus } from '../enums/attendance-status.enum';

export class UpsertAttendanceDto {
  @ApiProperty({ enum: AttendanceStatus })
  @IsEnum(AttendanceStatus)
  status!: AttendanceStatus;

  @ApiProperty({
    example: 2,
    minimum: 0,
    maximum: 10,
    description: 'Quantidade de avulsos',
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  guestsCount!: number;
}

export class AdminSetAttendanceDto extends UpsertAttendanceDto {
  @ApiPropertyOptional({
    enum: [1, 2],
    nullable: true,
    description: 'Vaga de goleiro; null libera',
  })
  @IsOptional()
  @IsIn([1, 2])
  goalkeeperSlot?: 1 | 2 | null;
}
