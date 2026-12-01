/** Person using the app. Identity = phone number (unique). */
import { Column, Entity } from 'typeorm';
import { SuperWithSoftDeleteEntity } from '@/database/entities/super-with-soft-delete.entity';

@Entity('users')
export class User extends SuperWithSoftDeleteEntity {
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  phone!: string;

  @Column({ name: 'phone_verified_at', type: 'timestamptz', nullable: true })
  phoneVerifiedAt!: Date | null;

  @Column({ type: 'boolean', default: true })
  active!: boolean;

  @Column({ name: 'token_version', type: 'int', default: 0 })
  tokenVersion!: number;

  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt!: Date | null;
}
