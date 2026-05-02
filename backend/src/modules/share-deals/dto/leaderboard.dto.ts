import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Leaderboard entry
 */
export class LeaderboardEntryDto {
  @ApiProperty()
  rank: number;

  @ApiProperty()
  userId: number;

  @ApiProperty()
  userName: string;

  @ApiPropertyOptional()
  avatar?: string;

  @ApiProperty()
  totalConversions: number;

  @ApiProperty()
  totalBonusVnd: number;

  @ApiProperty()
  totalBonusXu: number;

  @ApiProperty({ description: 'Is this the current user' })
  isCurrentUser: boolean;
}

/**
 * Leaderboard response
 */
export class LeaderboardResponseDto {
  @ApiProperty({ description: 'Period month (YYYY-MM)' })
  periodMonth: string;

  @ApiProperty({ description: 'Top users' })
  rankings: LeaderboardEntryDto[];

  @ApiPropertyOptional({ description: 'Current user rank (if not in top)' })
  currentUserRank?: LeaderboardEntryDto;

  @ApiProperty({ description: 'Total participants' })
  totalParticipants: number;

  @ApiPropertyOptional({ description: 'Prize info' })
  prizes?: {
    rank1: string;
    rank2: string;
    rank3: string;
    rank4_10?: string;
    rank11_100?: string;
  };
}
