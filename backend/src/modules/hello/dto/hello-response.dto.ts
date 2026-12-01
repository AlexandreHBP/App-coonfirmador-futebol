/* DTO de resposta do Hello World. */
import { ApiProperty } from '@nestjs/swagger';

export class HelloResponseDto {
  @ApiProperty({ example: 'Hello World' })
  message: string;

  @ApiProperty({ example: '2026-12-01T12:00:00.000Z', description: 'ISO 8601 UTC' })
  timestamp: string;
}
