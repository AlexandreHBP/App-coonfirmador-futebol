/** Writes a goalkeeper slot, turning the unique-index violation into 409 with the holder's name. */
import { ConflictException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Attendance } from '../entities/attendance.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';

export async function saveGoalkeeperSlot(
  repository: Repository<Attendance>,
  matchId: number,
  userId: number,
  slot: 1 | 2,
  updatedByUserId: number | null,
  guestsCount?: number,
): Promise<void> {
  try {
    await repository.upsert(
      {
        matchId,
        userId,
        status: AttendanceStatus.GOING,
        goalkeeperSlot: slot,
        updatedByUserId,
        ...(guestsCount !== undefined ? { guestsCount } : {}),
      },
      ['matchId', 'userId'],
    );
  } catch (error) {
    if ((error as { code?: string }).code !== '23505') throw error;
    const holder = await repository.findOne({
      where: { matchId, goalkeeperSlot: slot },
      relations: { user: true },
    });
    throw new ConflictException(
      `Vaga de Goleiro ${slot} já ocupada${holder?.user ? ` por ${holder.user.name}` : ''}`,
    );
  }
}
