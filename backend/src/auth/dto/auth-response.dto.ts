import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserResponseDto } from '@/modules/users/dto/user-response.dto';
import { type SessionScope } from '@/common/types/authenticated-user';

export class AuthResponseDto {
  @ApiProperty()
  accessToken!: string;

  @ApiProperty({ type: UserResponseDto })
  user!: UserResponseDto;

  @ApiProperty({ enum: ['full', 'group'] })
  scope!: SessionScope;

  @ApiPropertyOptional({ nullable: true })
  groupId!: number | null;
}

export class MeResponseDto extends UserResponseDto {
  @ApiProperty({ enum: ['full', 'group'] })
  scope!: SessionScope;

  @ApiPropertyOptional({ nullable: true })
  groupId!: number | null;
}
