import { ApiProperty } from '@nestjs/swagger';

export class InvitePreviewResponseDto {
  @ApiProperty() groupName!: string;
  @ApiProperty() memberCount!: number;
}

export class InviteCodeResponseDto {
  @ApiProperty({ description: 'Mostrado uma única vez' }) code!: string;
  @ApiProperty({ example: 'http://localhost:5173/convite/abc' }) url!: string;
}
