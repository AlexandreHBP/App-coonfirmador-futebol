/** Membership of a user in a group (role is per group). Soft-deleted when removed. */
import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Exclude } from 'class-transformer';
import { SuperWithSoftDeleteEntity } from '@/database/entities/super-with-soft-delete.entity';
import { User } from '@/modules/users/entities/user.entity';
import { Group } from './group.entity';
import { MemberRole } from '../enums/member-role.enum';

@Entity('group_members')
export class GroupMember extends SuperWithSoftDeleteEntity {
  @Column({ name: 'group_id', type: 'int' })
  groupId!: number;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'group_id' })
  group?: Group;

  @Column({ name: 'user_id', type: 'int' })
  userId!: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({
    type: 'enum',
    enum: MemberRole,
    enumName: 'member_role',
    default: MemberRole.PLAYER,
  })
  role!: MemberRole;

  @Exclude()
  @Column({
    name: 'access_token_hash',
    type: 'char',
    length: 64,
    nullable: true,
    unique: true,
  })
  accessTokenHash!: string | null;

  @Column({
    name: 'access_token_expires_at',
    type: 'timestamptz',
    nullable: true,
  })
  accessTokenExpiresAt!: Date | null;

  @Column({ name: 'link_version', type: 'int', default: 0 })
  linkVersion!: number;
}
