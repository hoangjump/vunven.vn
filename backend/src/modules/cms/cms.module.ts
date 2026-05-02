import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CmsController,
  AdminCmsController,
  BlogApiController,
} from './cms.controller';
import { CmsService } from './cms.service';
import { BlogApiKeyGuard } from './guards/blog-api-key.guard';
import {
  CmsCategory,
  CmsPost,
  CmsCareer,
  CmsPartnership,
  CmsContact,
  CmsFaq,
  CmsSetting,
} from './entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CmsCategory,
      CmsPost,
      CmsCareer,
      CmsPartnership,
      CmsContact,
      CmsFaq,
      CmsSetting,
    ]),
  ],
  controllers: [CmsController, AdminCmsController, BlogApiController],
  providers: [CmsService, BlogApiKeyGuard],
  exports: [CmsService],
})
export class CmsModule {}
