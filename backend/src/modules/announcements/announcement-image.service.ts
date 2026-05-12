import { BadRequestException, Injectable } from '@nestjs/common';
import { Readable } from 'stream';
import sharp from 'sharp';
import { Catbox } from 'node-catbox';

@Injectable()
export class AnnouncementImageService {
  private readonly catbox = new Catbox(process.env.CATBOX_USER_HASH || undefined);
  private readonly maxUploadBytes = 10 * 1024 * 1024;

  async uploadImage(file: Express.Multer.File): Promise<{ url: string; size: number }> {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn ảnh');
    }

    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('File upload phải là ảnh');
    }

    if (file.size > this.maxUploadBytes) {
      throw new BadRequestException('Ảnh tối đa 10MB trước khi nén');
    }

    const optimized = await sharp(file.buffer)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();

    const url = await this.catbox.uploadFileStream({
      stream: Readable.from(optimized),
      filename: `announcement-${Date.now()}.webp`,
      maxStreamBytes: 5 * 1024 * 1024,
    });

    return { url, size: optimized.length };
  }
}
