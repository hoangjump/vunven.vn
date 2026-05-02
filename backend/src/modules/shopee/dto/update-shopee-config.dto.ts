import { PartialType } from '@nestjs/swagger';
import { CreateShopeeConfigDto } from './create-shopee-config.dto';

export class UpdateShopeeConfigDto extends PartialType(CreateShopeeConfigDto) {}
