import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';
import { normalizePhone, PHONE_REGEX } from '@/common/utils/phone.util';

export const INVITE_CODE_REGEX = /^[A-Za-z0-9_-]{22}$/;

export class JoinGroupDto {
  @ApiProperty({ description: 'Código do convite (22 caracteres)' })
  @Length(22, 22)
  @Matches(INVITE_CODE_REGEX)
  code!: string;
}

export class QuickJoinDto {
  @ApiProperty({ example: 'Maria' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: '11999990000' })
  @Transform(({ value }) => normalizePhone(value))
  @Matches(PHONE_REGEX, { message: 'Telefone inválido' })
  phone!: string;
}
