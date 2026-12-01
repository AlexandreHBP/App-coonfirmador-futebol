import { ApiProperty } from '@nestjs/swagger';
import { User } from '../entities/user.entity';

export class UserResponseDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty({ example: '5511999990000' })
  phone!: string;

  @ApiProperty()
  phoneVerified!: boolean;

  static from(user: User): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      phoneVerified: !!user.phoneVerifiedAt,
    };
  }
}
