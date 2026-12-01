/** A single game created by a group admin (no recurrence). Times are UTC. */
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { SuperEntity } from '@/database/entities/super.entity';
import { Group } from '@/modules/groups/entities/group.entity';
import { User } from '@/modules/users/entities/user.entity';
import { MatchStatus } from '../enums/match-status.enum';

@Entity('matches')
export class Match extends SuperEntity {
  @Column({ name: 'group_id', type: 'int' })
  groupId!: number;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group?: Group;

  @Column({ name: 'created_by_user_id', type: 'int' })
  createdByUserId!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_user_id' })
  createdBy?: User;

  @Column({ name: 'scheduled_at', type: 'timestamptz' })
  scheduledAt!: Date;

  @Column({ name: 'response_deadline_at', type: 'timestamptz' })
  responseDeadlineAt!: Date;

  @Column({ name: 'reminder_at', type: 'timestamptz', nullable: true })
  reminderAt!: Date | null;

  @Column({ name: 'reminder_sent_at', type: 'timestamptz', nullable: true })
  reminderSentAt!: Date | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  location!: string | null;

  @Column({
    type: 'enum',
    enum: MatchStatus,
    enumName: 'match_status',
    default: MatchStatus.SCHEDULED,
  })
  status!: MatchStatus;
}
