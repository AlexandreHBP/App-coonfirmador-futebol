/** Stores notifications in the inbox table (INSERT ... ON CONFLICT DO NOTHING, batches of 500). */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../entities/notification.entity';
import { NotificationChannel } from '../enums/notification-channel.enum';
import {
  NotificationSender,
  OutgoingNotification,
} from './notification-sender.interface';

const BATCH_SIZE = 500;

@Injectable()
export class InAppNotificationSender implements NotificationSender {
  readonly channel = NotificationChannel.IN_APP;

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
  ) {}

  async send(batch: OutgoingNotification[]): Promise<void> {
    for (let i = 0; i < batch.length; i += BATCH_SIZE) {
      const chunk = batch.slice(i, i + BATCH_SIZE);
      await this.notificationRepository
        .createQueryBuilder()
        .insert()
        .into(Notification)
        .values(chunk)
        .orIgnore()
        .execute();
    }
  }
}
