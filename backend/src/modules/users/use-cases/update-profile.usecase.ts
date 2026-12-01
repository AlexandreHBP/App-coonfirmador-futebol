/** Updates the logged user's display name. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { User } from '../entities/user.entity';

export interface UpdateProfile {
  updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto>;
}

@Injectable()
export class UpdateProfileUseCase implements UpdateProfile {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    user.name = dto.name.trim();
    await this.userRepository.save(user);
    return UserResponseDto.from(user);
  }
}
