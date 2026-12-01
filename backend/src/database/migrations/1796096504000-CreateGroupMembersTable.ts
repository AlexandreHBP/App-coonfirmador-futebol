import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateGroupMembersTable1796096504000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE member_role AS ENUM ('admin', 'player');
      CREATE TABLE group_members (
        id SERIAL PRIMARY KEY,
        group_id INT NOT NULL,
        user_id INT NOT NULL,
        role member_role NOT NULL DEFAULT 'player',
        access_token_hash CHAR(64),
        link_version INT NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        deleted_at TIMESTAMPTZ,
        CONSTRAINT uq_group_members_access_token_hash UNIQUE (access_token_hash),
        CONSTRAINT fk_group_members_group FOREIGN KEY (group_id)
          REFERENCES groups (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_group_members_user FOREIGN KEY (user_id)
          REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
      );
      CREATE UNIQUE INDEX uq_group_members_group_user_active ON group_members (group_id, user_id) WHERE deleted_at IS NULL;
      CREATE INDEX idx_group_members_user_active ON group_members (user_id) WHERE deleted_at IS NULL;
      CREATE INDEX idx_group_members_group_active ON group_members (group_id) WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX idx_group_members_group_active;
      DROP INDEX idx_group_members_user_active;
      DROP INDEX uq_group_members_group_user_active;
      DROP TABLE group_members;
      DROP TYPE member_role;
    `);
  }
}
