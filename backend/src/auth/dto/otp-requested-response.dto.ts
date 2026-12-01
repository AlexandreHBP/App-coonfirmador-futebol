import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OtpRequestedResponseDto {
  @ApiProperty({ example: 600 })
  expiresInSeconds!: number;

  @ApiPropertyOptional({ description: 'Somente em desenvolvimento' })
  devCode?: string;
}
