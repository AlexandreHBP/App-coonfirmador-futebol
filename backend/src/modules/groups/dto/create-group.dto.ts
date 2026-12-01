import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsTimeZone,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: 'Racha da Quinta' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 'America/Sao_Paulo' })
  @IsOptional()
  @IsTimeZone()
  timezone?: string;

  @ApiPropertyOptional({ example: 'Quadra do Parque' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  defaultLocation?: string;

  @ApiPropertyOptional({
    example: 120,
    description: 'Minutos antes do jogo para fechar respostas',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10080)
  defaultDeadlineMinutes?: number;

  @ApiPropertyOptional({
    example: 180,
    description: 'Minutos antes do prazo para lembrar pendentes',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10080)
  defaultReminderMinutes?: number;
}

export class UpdateGroupDto extends PartialType(CreateGroupDto) {}
