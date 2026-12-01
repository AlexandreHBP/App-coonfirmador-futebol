/** Revokes every session of the user (all devices) by bumping token_version atomically. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { LogoutAllSessions } from './interfaces';

@Injectable()
export class LogoutAllSessionsUseCase implements LogoutAllSessions {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
  ) {}

  async logoutAllSessions(userId: number): Promise<void> {
    await this.userRepository.increment({ id: userId }, 'tokenVersion', 1);
  }
}
