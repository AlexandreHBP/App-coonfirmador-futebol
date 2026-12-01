/** One answer per (match, user): going/not_going, guests and optional goalkeeper slot. */
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { JunctionEntity } from '@/database/entities/junction.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Match } from './match.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';

@Entity('attendances')
export class Attendance extends JunctionEntity {
  @PrimaryColumn({ name: 'match_id', type: 'int' })
  matchId!: number;

  @ManyToOne(() => Match, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'match_id' })
  match?: Match;

  @PrimaryColumn({ name: 'user_id', type: 'int' })
  userId!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({
    type: 'enum',
    enum: AttendanceStatus,
    enumName: 'attendance_status',
  })
  status!: AttendanceStatus;

  @Column({ name: 'guests_count', type: 'smallint', default: 0 })
  guestsCount!: number;

  @Column({ name: 'goalkeeper_slot', type: 'smallint', nullable: true })
  goalkeeperSlot!: number | null;

  @Column({ name: 'updated_by_user_id', type: 'int', nullable: true })
  updatedByUserId!: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'updated_by_user_id' })
  updatedBy?: User;
}
