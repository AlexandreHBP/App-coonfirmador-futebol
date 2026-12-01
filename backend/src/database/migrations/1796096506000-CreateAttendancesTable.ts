import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAttendancesTable1796096506000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE attendance_status AS ENUM ('going', 'not_going');
      CREATE TABLE attendances (
        match_id INT NOT NULL,
        user_id INT NOT NULL,
        status attendance_status NOT NULL,
        guests_count SMALLINT NOT NULL DEFAULT 0,
        goalkeeper_slot SMALLINT,
        updated_by_user_id INT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT pk_attendances PRIMARY KEY (match_id, user_id),
        CONSTRAINT ck_attendances_guests_range CHECK (guests_count BETWEEN 0 AND 10),
        CONSTRAINT ck_attendances_guests_only_going CHECK (status = 'going' OR guests_count = 0),
        CONSTRAINT ck_attendances_slot_valid CHECK (goalkeeper_slot IN (1, 2)),
        CONSTRAINT ck_attendances_slot_only_going CHECK (goalkeeper_slot IS NULL OR status = 'going'),
        CONSTRAINT fk_attendances_match FOREIGN KEY (match_id)
          REFERENCES matches (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_attendances_user FOREIGN KEY (user_id)
          REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_attendances_updated_by FOREIGN KEY (updated_by_user_id)
          REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
      );
      CREATE UNIQUE INDEX uq_attendances_match_slot ON attendances (match_id, goalkeeper_slot) WHERE goalkeeper_slot IS NOT NULL;
      CREATE INDEX idx_attendances_user ON attendances (user_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX idx_attendances_user;
      DROP INDEX uq_attendances_match_slot;
      DROP TABLE attendances;
      DROP TYPE attendance_status;
    `);
  }
}
