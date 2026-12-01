/** Marks one (owned) or all of the user's notifications as read. */
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { AuthenticatedUser } from '@/common/types/authenticated-user';
import { Notification } from '../entities/notification.entity';
import { MarkAllNotificationsRead, MarkNotificationRead } from './interfaces';
import { ownNotificationsScope } from './list-my-notifications.usecase';

@Injectable()
export class MarkNotificationsReadUseCase
  implements MarkNotificationRead, MarkAllNotificationsRead
{
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  async markNotificationRead(
    user: AuthenticatedUser,
    id: number,
  ): Promise<void> {
    const exists = await this.notificationRepository.exist({
      where: { id, ...ownNotificationsScope(user) },
    });
    if (!exists) throw new NotFoundException('Aviso não encontrado');
    await this.notificationRepository.update(
      { id, readAt: IsNull() },
      { readAt: new Date() },
    );
  }

  async markAllNotificationsRead(user: AuthenticatedUser): Promise<void> {
    await this.notificationRepository.update(
      { ...ownNotificationsScope(user), readAt: IsNull() },
      { readAt: new Date() },
    );
  }
}
