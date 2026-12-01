/** A "racha": isolated set of members, matches and attendances. */
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Exclude } from 'class-transformer';
import { SuperWithSoftDeleteEntity } from '@/database/entities/super-with-soft-delete.entity';
import { User } from '@/modules/users/entities/user.entity';

@Entity('groups')
export class Group extends SuperWithSoftDeleteEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 50, default: 'America/Sao_Paulo' })
  timezone!: string;

  @Column({
    name: 'default_location',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  defaultLocation!: string | null;

  @Column({ name: 'default_deadline_minutes', type: 'int', default: 120 })
  defaultDeadlineMinutes!: number;

  @Column({ name: 'default_reminder_minutes', type: 'int', default: 180 })
  defaultReminderMinutes!: number;

  @Exclude()
  @Column({
    name: 'invite_code_hash',
    type: 'char',
    length: 64,
    nullable: true,
    unique: true,
  })
  inviteCodeHash!: string | null;

  @Column({ name: 'invite_expires_at', type: 'timestamptz', nullable: true })
  inviteExpiresAt!: Date | null;

  @Column({ name: 'created_by_user_id', type: 'int' })
  createdByUserId!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by_user_id' })
  createdBy?: User;
}
