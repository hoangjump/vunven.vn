import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Announcement } from './entities/announcement.entity';
import { AnnouncementLike } from './entities/announcement-like.entity';
import { AnnouncementComment } from './entities/announcement-comment.entity';
import {
  CreateAnnouncementDto,
  UpdateAnnouncementDto,
  CreateCommentDto,
} from './dto/announcement.dto';

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private announcementRepo: Repository<Announcement>,
    @InjectRepository(AnnouncementLike)
    private likeRepo: Repository<AnnouncementLike>,
    @InjectRepository(AnnouncementComment)
    private commentRepo: Repository<AnnouncementComment>,
  ) {}

  /**
   * Get active announcements (public)
   */
  async getAnnouncements(limit = 10, page = 1, userId?: number) {
    const [data, total] = await this.announcementRepo.findAndCount({
      where: { isActive: true },
      order: { publishedAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });

    // Attach isLiked if user is logged in
    if (userId && data.length > 0) {
      const announcementIds = data.map((a) => a.id);
      const likes = await this.likeRepo
        .createQueryBuilder('like')
        .where('like.announcement_id IN (:...ids)', { ids: announcementIds })
        .andWhere('like.user_id = :userId', { userId })
        .getMany();
      const likedSet = new Set(likes.map((l) => l.announcementId));
      data.forEach((a) => {
        a.isLiked = likedSet.has(a.id);
      });
    }

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get single announcement by ID
   */
  async getAnnouncementById(id: number) {
    return this.announcementRepo.findOne({
      where: { id, isActive: true },
    });
  }

  /**
   * Create announcement (admin)
   */
  async create(dto: CreateAnnouncementDto, authorId: number) {
    const announcement = this.announcementRepo.create({
      ...dto,
      authorId,
      publishedAt: new Date(),
    });
    return this.announcementRepo.save(announcement);
  }

  /**
   * Update announcement (admin)
   */
  async update(id: number, dto: UpdateAnnouncementDto) {
    await this.announcementRepo.update(id, dto);
    return this.announcementRepo.findOne({ where: { id } });
  }

  /**
   * Delete announcement (admin)
   */
  async delete(id: number) {
    await this.announcementRepo.update(id, { isActive: false });
    return { success: true };
  }

  /**
   * Get all announcements including inactive (admin)
   */
  async getAllAdmin(limit = 20, page = 1) {
    const [data, total] = await this.announcementRepo.findAndCount({
      order: { publishedAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ==================== LIKES ====================

  /**
   * Toggle like on announcement
   */
  async toggleLike(announcementId: number, userId: number) {
    const announcement = await this.announcementRepo.findOne({
      where: { id: announcementId, isActive: true },
    });
    if (!announcement) throw new NotFoundException('Không tìm thấy thông báo');

    const existing = await this.likeRepo.findOne({
      where: { announcementId, userId },
    });

    if (existing) {
      await this.likeRepo.remove(existing);
      await this.announcementRepo.decrement(
        { id: announcementId },
        'likeCount',
        1,
      );
      const updated = await this.announcementRepo.findOne({
        where: { id: announcementId },
      });
      return { liked: false, likeCount: updated?.likeCount || 0 };
    } else {
      await this.likeRepo.save({ announcementId, userId });
      await this.announcementRepo.increment(
        { id: announcementId },
        'likeCount',
        1,
      );
      const updated = await this.announcementRepo.findOne({
        where: { id: announcementId },
      });
      return { liked: true, likeCount: updated?.likeCount || 0 };
    }
  }

  // ==================== COMMENTS ====================

  /**
   * Get comments for an announcement
   */
  async getComments(announcementId: number, limit = 20, page = 1) {
    const [data, total] = await this.commentRepo.findAndCount({
      where: { announcementId, parentId: null as unknown as undefined },
      relations: ['user', 'replies', 'replies.user'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });

    const comments = data.map((c) => this.transformComment(c));

    return {
      data: comments,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Create a comment
   */
  async createComment(
    announcementId: number,
    userId: number,
    dto: CreateCommentDto,
  ) {
    const announcement = await this.announcementRepo.findOne({
      where: { id: announcementId, isActive: true },
    });
    if (!announcement) throw new NotFoundException('Không tìm thấy thông báo');

    if (dto.parentId) {
      const parent = await this.commentRepo.findOne({
        where: { id: dto.parentId, announcementId },
      });
      if (!parent) throw new NotFoundException('Không tìm thấy comment gốc');
    }

    const comment = await this.commentRepo.save({
      announcementId,
      userId,
      content: dto.content,
      parentId: dto.parentId || null,
    });

    await this.announcementRepo.increment(
      { id: announcementId },
      'commentCount',
      1,
    );

    const full = await this.commentRepo.findOne({
      where: { id: comment.id },
      relations: ['user'],
    });

    return this.transformComment(full!);
  }

  /**
   * Delete a comment
   */
  async deleteComment(commentId: number, userId: number, isAdmin = false) {
    const comment = await this.commentRepo.findOne({
      where: { id: commentId },
    });
    if (!comment) throw new NotFoundException('Không tìm thấy comment');

    if (comment.userId !== userId && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền xoá comment này');
    }

    const repliesCount = await this.commentRepo.count({
      where: { parentId: commentId },
    });
    const totalToDecrement = 1 + repliesCount;

    await this.commentRepo.delete(commentId);
    await this.announcementRepo.decrement(
      { id: comment.announcementId },
      'commentCount',
      totalToDecrement,
    );

    return { success: true };
  }

  private transformComment(c: AnnouncementComment) {
    return {
      id: c.id,
      content: c.content,
      parentId: c.parentId,
      createdAt: c.createdAt,
      user: c.user
        ? {
            id: c.user.userId,
            fullName: c.user.fullName,
            avatar: c.user.avatar,
          }
        : null,
      replies:
        c.replies?.map((r) => ({
          id: r.id,
          content: r.content,
          createdAt: r.createdAt,
          user: r.user
            ? {
                id: r.user.userId,
                fullName: r.user.fullName,
                avatar: r.user.avatar,
              }
            : null,
        })) || [],
    };
  }
}
