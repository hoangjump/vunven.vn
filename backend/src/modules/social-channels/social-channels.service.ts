import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SocialChannel } from './entities/social-channel.entity';
import {
  CreateSocialChannelDto,
  UpdateSocialChannelDto,
} from './dto/social-channel.dto';

@Injectable()
export class SocialChannelsService {
  constructor(
    @InjectRepository(SocialChannel)
    private readonly repo: Repository<SocialChannel>,
  ) {}

  /** Public: chỉ trả về active channels, sorted */
  async findAllPublic(): Promise<SocialChannel[]> {
    return this.repo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  /** Admin: trả về tất cả */
  async findAll(): Promise<SocialChannel[]> {
    return this.repo.find({
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
  }

  async findOne(id: number): Promise<SocialChannel> {
    const channel = await this.repo.findOne({ where: { id } });
    if (!channel) throw new NotFoundException('Social channel not found');
    return channel;
  }

  async create(dto: CreateSocialChannelDto): Promise<SocialChannel> {
    const channel = this.repo.create(dto);
    return this.repo.save(channel);
  }

  async update(
    id: number,
    dto: UpdateSocialChannelDto,
  ): Promise<SocialChannel> {
    const channel = await this.findOne(id);
    Object.assign(channel, dto);
    return this.repo.save(channel);
  }

  async remove(id: number): Promise<void> {
    const channel = await this.findOne(id);
    await this.repo.remove(channel);
  }
}
