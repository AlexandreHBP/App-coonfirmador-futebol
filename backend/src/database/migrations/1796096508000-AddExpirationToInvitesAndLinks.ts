import { MigrationInterface, QueryRunner } from 'typeorm';

/** Invite codes and personal links now expire; existing credentials get a 30 day window. */
export class AddExpirationToInvitesAndLinks1796096508000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE groups ADD COLUMN invite_expires_at TIMESTAMPTZ;
      ALTER TABLE group_members ADD COLUMN access_token_expires_at TIMESTAMPTZ;
      UPDATE groups SET invite_expires_at = now() + interval '30 days'
        WHERE invite_code_hash IS NOT NULL;
      UPDATE group_members SET access_token_expires_at = now() + interval '30 days'
        WHERE access_token_hash IS NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE group_members DROP COLUMN access_token_expires_at;
      ALTER TABLE groups DROP COLUMN invite_expires_at;
    `);
  }
}
