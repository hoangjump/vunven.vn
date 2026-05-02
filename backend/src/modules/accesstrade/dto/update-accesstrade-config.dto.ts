import { PartialType } from '@nestjs/swagger';
import { CreateAccessTradeConfigDto } from './create-accesstrade-config.dto';

export class UpdateAccessTradeConfigDto extends PartialType(
  CreateAccessTradeConfigDto,
) {}
