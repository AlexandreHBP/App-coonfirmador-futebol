import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNotificationsTable1796096507000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE notification_type AS ENUM ('match_reminder', 'match_time_changed', 'match_cancelled');
      CREATE TABLE notifications (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL,
        group_id INT NOT NULL,
        match_id INT,
        type notification_type NOT NULL,
        title VARCHAR(120) NOT NULL,
        body VARCHAR(500) NOT NULL,
        dedupe_key VARCHAR(120) NOT NULL,
        read_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT uq_notifications_user_dedupe UNIQUE (user_id, dedupe_key),
        CONSTRAINT fk_notifications_user FOREIGN KEY (user_id)
          REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_notifications_group FOREIGN KEY (group_id)
          REFERENCES groups (id) ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT fk_notifications_match FOREIGN KEY (match_id)
          REFERENCES matches (id) ON DELETE CASCADE ON UPDATE CASCADE
      );
      CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);
      CREATE INDEX idx_notifications_user_unread ON notifications (user_id) WHERE read_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX idx_notifications_user_unread;
      DROP INDEX idx_notifications_user_created;
      DROP TABLE notifications;
      DROP TYPE notification_type;
    `);
  }
}
