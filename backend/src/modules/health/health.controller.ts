import {
  Controller,
  Get,
  ServiceUnavailableException,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { type Queue } from 'bull';
import { DataSource } from 'typeorm';
import { Public } from '@/common/decorators/public.decorator';

@ApiTags('Health')
@Public()
@Controller({ path: 'health', version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    @InjectQueue('scheduler') private readonly queue: Queue,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Saúde do serviço (Postgres + Redis)' })
  @ApiResponse({ status: 200, description: '{ status, db, redis }' })
  @ApiResponse({ status: 503, description: 'Dependência indisponível' })
  async check(): Promise<{ status: string; db: string; redis: string }> {
    const db = await this.dataSource.query('SELECT 1').then(
      () => 'up',
      () => 'down',
    );
    const redis = await this.queue.client.ping().then(
      () => 'up',
      () => 'down',
    );
    const result = {
      status: db === 'up' && redis === 'up' ? 'ok' : 'error',
      db,
      redis,
    };
    if (result.status !== 'ok') throw new ServiceUnavailableException(result);
    return result;
  }
}
