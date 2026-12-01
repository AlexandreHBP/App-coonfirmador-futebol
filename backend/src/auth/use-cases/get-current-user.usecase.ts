/** Returns the logged user with the session scope. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '@/common/types/authenticated-user';
import { User } from '@/modules/users/entities/user.entity';
import { UserResponseDto } from '@/modules/users/dto/user-response.dto';
import { MeResponseDto } from '../dto/auth-response.dto';
import { GetCurrentUser } from './interfaces';

@Injectable()
export class GetCurrentUserUseCase implements GetCurrentUser {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async getCurrentUser(auth: AuthenticatedUser): Promise<MeResponseDto> {
    const user = await this.userRepository.findOne({
      where: { id: auth.userId },
    });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return {
      ...UserResponseDto.from(user),
      scope: auth.scope,
      groupId: auth.groupId ?? null,
    };
  }
}
