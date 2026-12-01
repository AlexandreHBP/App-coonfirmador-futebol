import { ApiProperty } from '@nestjs/swagger';
import { Length, Matches } from 'class-validator';

export class LinkLoginDto {
  @ApiProperty({
    description: 'Token do link pessoal (43 caracteres base64url)',
  })
  @Length(43, 43)
  @Matches(/^[A-Za-z0-9_-]+$/)
  token!: string;
}
