import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { normalizePhone, PHONE_REGEX } from '@/common/utils/phone.util';
import { GroupMember } from '../entities/group-member.entity';
import { MemberRole } from '../enums/member-role.enum';

export class CreateMemberDto {
  @ApiProperty({ example: 'Carlos' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: '11988880000' })
  @Transform(({ value }) => normalizePhone(value))
  @Matches(PHONE_REGEX, { message: 'Telefone inválido' })
  phone!: string;
}

export class UpdateMemberDto {
  @ApiPropertyOptional({ enum: MemberRole })
  @IsOptional()
  @IsEnum(MemberRole)
  role?: MemberRole;
}

export class MemberResponseDto {
  @ApiProperty({ description: 'ID da participação (memberId)' }) id!: number;
  @ApiProperty() userId!: number;
  @ApiProperty() name!: string;
  @ApiProperty({
    nullable: true,
    description: 'Visível apenas para administradores',
  })
  phone!: string | null;
  @ApiProperty({ enum: MemberRole }) role!: MemberRole;
  @ApiProperty() hasPersonalLink!: boolean;
  @ApiProperty() createdAt!: Date;

  static from(
    member: GroupMember,
    name: string,
    phone: string,
    showPhone: boolean,
  ): MemberResponseDto {
    return {
      id: member.id,
      userId: member.userId,
      name,
      phone: showPhone ? phone : null,
      role: member.role,
      hasPersonalLink: !!member.accessTokenHash,
      createdAt: member.createdAt,
    };
  }
}

export class PersonalLinkResponseDto {
  @ApiProperty({ type: MemberResponseDto }) member!: MemberResponseDto;
  @ApiProperty({
    nullable: true,
    description:
      'Mostrado uma única vez. Nulo quando o telefone já tem conta: a pessoa entra por código/convite',
  })
  token!: string | null;
  @ApiProperty({ nullable: true }) url!: string | null;
}
