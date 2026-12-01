import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';
import { normalizePhone, PHONE_REGEX } from '@/common/utils/phone.util';

export class RequestOtpDto {
  @ApiProperty({ example: '(11) 99999-0000', description: 'Celular com DDD' })
  @Transform(({ value }) => normalizePhone(value))
  @Matches(PHONE_REGEX, { message: 'Telefone inválido' })
  phone!: string;
}
