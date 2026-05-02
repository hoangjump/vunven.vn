import { IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Join Room DTO
 */
export class JoinRoomDto {
  @ApiProperty({ description: 'Room ID to join' })
  @IsInt()
  roomId: number;
}
