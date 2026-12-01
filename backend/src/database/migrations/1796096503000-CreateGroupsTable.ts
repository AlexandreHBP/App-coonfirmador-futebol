import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateGroupsTable1796096503000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE groups (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        timezone VARCHAR(50) NOT NULL DEFAULT 'America/Sao_Paulo',
        default_location VARCHAR(150),
        default_deadline_minutes INT NOT NULL DEFAULT 120,
        default_reminder_minutes INT NOT NULL DEFAULT 180,
        invite_code_hash CHAR(64),
        created_by_user_id INT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        deleted_at TIMESTAMPTZ,
        CONSTRAINT uq_groups_invite_code_hash UNIQUE (invite_code_hash),
        CONSTRAINT fk_groups_created_by FOREIGN KEY (created_by_user_id)
          REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
      CREATE INDEX idx_groups_created_by ON groups (created_by_user_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX idx_groups_created_by;
      DROP TABLE groups;
    `);
  }
}
