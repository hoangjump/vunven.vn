import { PartialType } from '@nestjs/swagger';
import { CreateAccessTradeCampaignLinkDto } from './create-accesstrade-campaign-link.dto';

export class UpdateAccessTradeCampaignLinkDto extends PartialType(
  CreateAccessTradeCampaignLinkDto,
) {}
