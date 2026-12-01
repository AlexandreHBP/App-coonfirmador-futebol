/** Inbox of the logged user. 'group' scoped sessions only see that group's notifications. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, IsNull, Repository } from 'typeorm';
import { AuthenticatedUser } from '@/common/types/authenticated-user';
import {
  ListNotificationsQueryDto,
  NotificationListResponseDto,
  NotificationResponseDto,
} from '../dto/notification.dto';
import { Notification } from '../entities/notification.entity';
import { ListMyNotifications } from './interfaces';

export function ownNotificationsScope(
  user: AuthenticatedUser,
): FindOptionsWhere<Notification> {
  return user.scope === 'group'
    ? { userId: user.userId, groupId: user.groupId }
    : { userId: user.userId };
}

@Injectable()
export class ListMyNotificationsUseCase implements ListMyNotifications {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  async listMyNotifications(
    user: AuthenticatedUser,
    query: ListNotificationsQueryDto,
  ): Promise<NotificationListResponseDto> {
    const scope = ownNotificationsScope(user);
    const [rows, total] = await this.notificationRepository.findAndCount({
      where: query.unread ? { ...scope, readAt: IsNull() } : scope,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    const unreadCount = await this.notificationRepository.count({
      where: { ...scope, readAt: IsNull() },
    });
    return {
      items: rows.map((n) => NotificationResponseDto.from(n)),
      total,
      page: query.page,
      limit: query.limit,
      unreadCount,
    };
  }
}
