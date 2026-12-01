/** One-time code (OTP) sent to a phone. Only the bcrypt hash of the code is stored. */
import { Column, Entity } from 'typeorm';
import { Exclude } from 'class-transformer';
import { SuperEntity } from '@/database/entities/super.entity';

@Entity('phone_verifications')
export class PhoneVerification extends SuperEntity {
  @Column({ type: 'varchar', length: 20 })
  phone!: string;

  @Exclude()
  @Column({ name: 'code_hash', type: 'varchar', length: 255 })
  codeHash!: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt!: Date;

  @Column({ type: 'smallint', default: 0 })
  attempts!: number;

  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true })
  consumedAt!: Date | null;
}
