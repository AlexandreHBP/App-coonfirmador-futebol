import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMatchesTable1796096505000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE match_status AS ENUM ('scheduled', 'finished', 'cancelled');
      CREATE TABLE matches (
        id SERIAL PRIMARY KEY,
        group_id INT NOT NULL,
        created_by_user_id INT NOT NULL,
        scheduled_at TIMESTAMPTZ NOT NULL,
        response_deadline_at TIMESTAMPTZ NOT NULL,
        reminder_at TIMESTAMPTZ,
        reminder_sent_at TIMESTAMPTZ,
        location VARCHAR(150),
        status match_status NOT NULL DEFAULT 'scheduled',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT ck_matches_deadline_before_start CHECK (response_deadline_at <= scheduled_at),
        CONSTRAINT ck_matches_reminder_before_deadline CHECK (reminder_at IS NULL OR reminder_at < response_deadline_at),
        CONSTRAINT fk_matches_group FOREIGN KEY (group_id)
          REFERENCES groups (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_matches_created_by FOREIGN KEY (created_by_user_id)
          REFERENCES users (id) ON DELETE RESTRICT ON UPDATE CASCADE
      );
      CREATE UNIQUE INDEX uq_matches_group_scheduled ON matches (group_id) WHERE status = 'scheduled';
      CREATE INDEX idx_matches_group_scheduled_at ON matches (group_id, scheduled_at DESC);
      CREATE INDEX idx_matches_pending_reminder ON matches (reminder_at) WHERE status = 'scheduled' AND reminder_sent_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX idx_matches_pending_reminder;
      DROP INDEX idx_matches_group_scheduled_at;
      DROP INDEX uq_matches_group_scheduled;
      DROP TABLE matches;
      DROP TYPE match_status;
    `);
  }
}
