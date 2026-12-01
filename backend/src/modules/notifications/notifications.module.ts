/** Notifications: in-app inbox, Bull queue 'notifications', reminders sweep and senders. */
import { Logger, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { Attendance } from '@/modules/matches/entities/attendance.entity';
import { Match } from '@/modules/matches/entities/match.entity';
import { InAppNotificationSender } from './channels/in-app-notification-sender';
import { NotificationDispatcher } from './channels/notification-dispatcher';
import {
  NOTIFICATION_SENDERS,
  NotificationSender,
} from './channels/notification-sender.interface';
import { Notification } from './entities/notification.entity';
import { NotificationsController } from './notifications.controller';
import { NotificationsProcessor } from './processors/notifications.processor';
import { MatchRemindersScheduler } from './schedulers/match-reminders.scheduler';
import { EnqueueMatchNotificationUseCase } from './use-cases/enqueue-match-notification.usecase';
import { ListMyNotificationsUseCase } from './use-cases/list-my-notifications.usecase';
import { MarkNotificationsReadUseCase } from './use-cases/mark-notifications-read.usecase';
import { NotifyMatchCancelledUseCase } from './use-cases/notify-match-cancelled.usecase';
import { NotifyMatchTimeChangedUseCase } from './use-cases/notify-match-time-changed.usecase';
import { NotifyPendingMembersUseCase } from './use-cases/notify-pending-members.usecase';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'notifications' }),
    TypeOrmModule.forFeature([
      Notification,
      Match,
      Group,
      GroupMember,
      Attendance,
    ]),
  ],
  controllers: [NotificationsController],
  providers: [
    InAppNotificationSender,
    {
      provide: NOTIFICATION_SENDERS,
      inject: [ConfigService, InAppNotificationSender],
      useFactory: (
        config: ConfigService,
        inApp: InAppNotificationSender,
      ): NotificationSender[] => {
        const enabled = config
          .get<string>('NOTIFICATION_CHANNELS', 'in_app')
          .split(',')
          .map((c) => c.trim());
        const senders: NotificationSender[] = [];
        for (const channel of enabled) {
          if (channel === 'in_app') senders.push(inApp);
          else
            new Logger('NotificationsModule').warn(
              `Channel "${channel}" not implemented; ignored`,
            );
        }
        return senders.length ? senders : [inApp];
      },
    },
    NotificationDispatcher,
    EnqueueMatchNotificationUseCase,
    NotifyPendingMembersUseCase,
    NotifyMatchTimeChangedUseCase,
    NotifyMatchCancelledUseCase,
    ListMyNotificationsUseCase,
    MarkNotificationsReadUseCase,
    NotificationsProcessor,
    MatchRemindersScheduler,
  ],
  exports: [EnqueueMatchNotificationUseCase],
})
export class NotificationsModule {}
