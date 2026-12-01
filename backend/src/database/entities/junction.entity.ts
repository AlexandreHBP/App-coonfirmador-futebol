/**
 * Base class for junction/association tables with composite primary keys.
 * Provides only created_at/updated_at; the subclass declares its own @PrimaryColumn pair.
 */
import { BaseEntity, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export abstract class JunctionEntity extends BaseEntity {
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
