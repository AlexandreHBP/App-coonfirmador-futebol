import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateMatchDto {
  @ApiProperty({
    example: '2026-12-10T23:30:00.000Z',
    description: 'Horário do jogo (UTC ISO 8601)',
  })
  @IsISO8601({ strict: true })
  scheduledAt!: string;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Padrão: horário do jogo - prazo padrão do grupo',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  responseDeadlineAt?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: 'Lembrete para quem não respondeu; null = sem lembrete',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  reminderAt?: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'Quadra do Parque' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  location?: string | null;
}

export class UpdateMatchDto extends PartialType(CreateMatchDto) {}
