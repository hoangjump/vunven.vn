import { Module } from '@nestjs/common';
import { GsheetsController } from './gsheets.controller';
import { GsheetsService } from './gsheets.service';
import { UsersModule } from '@modules/users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [GsheetsController],
  providers: [GsheetsService],
  exports: [GsheetsService],
})
export class GsheetsModule {}
