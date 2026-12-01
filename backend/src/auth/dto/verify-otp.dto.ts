import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { normalizePhone, PHONE_REGEX } from '@/common/utils/phone.util';

export class VerifyOtpDto {
  @ApiProperty({ example: '11999990000' })
  @Transform(({ value }) => normalizePhone(value))
  @Matches(PHONE_REGEX, { message: 'Telefone inválido' })
  phone!: string;

  @ApiProperty({ example: '123456' })
  @Matches(/^\d{6}$/, { message: 'Código deve ter 6 dígitos' })
  code!: string;

  @ApiPropertyOptional({
    example: 'João',
    description: 'Obrigatório no primeiro acesso',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;
}
