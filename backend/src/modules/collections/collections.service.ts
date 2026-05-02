import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Collection } from './entities/collection.entity';
import { CollectionItem } from './entities/collection-item.entity';
import { SavedProduct } from './entities/saved-product.entity';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';

@Injectable()
export class CollectionsService {
  constructor(
    @InjectRepository(Collection)
    private readonly collectionRepo: Repository<Collection>,
    @InjectRepository(CollectionItem)
    private readonly itemRepo: Repository<CollectionItem>,
    @InjectRepository(SavedProduct)
    private readonly savedProductRepo: Repository<SavedProduct>,
  ) {}

  /* ===== CRUD Collection ===== */

  async createCollection(
    userId: number,
    dto: CreateCollectionDto,
  ): Promise<Collection> {
    const slug = dto.slug || this.generateSlug();

    const existing = await this.collectionRepo.findOne({ where: { slug } });
    if (existing)
      throw new ConflictException('Slug đã tồn tại, vui lòng chọn slug khác');

    const collection = this.collectionRepo.create({
      userId,
      title: dto.title,
      description: dto.description,
      slug,
      coverImage: dto.coverImage,
      isPublic: dto.isPublic ?? true,
    });

    return this.collectionRepo.save(collection);
  }

  async getUserCollections(userId: number): Promise<unknown[]> {
    const raw = await this.collectionRepo
      .createQueryBuilder('c')
      .loadRelationCountAndMap('c.itemCount', 'c.items')
      .where('c.user_id = :userId', { userId })
      .orderBy('c.created_at', 'DESC')
      .getMany();

    return raw;
  }

  async getCollection(
    userId: number,
    collectionId: number,
  ): Promise<Collection> {
    const collection = await this.collectionRepo.findOne({
      where: { id: collectionId, userId },
      relations: ['items', 'items.savedProduct'],
    });
    if (!collection) throw new NotFoundException('Bộ sưu tập không tìm thấy');

    if (collection.items) {
      collection.items.sort((a, b) => a.sortOrder - b.sortOrder);
    }

    return collection;
  }

  async updateCollection(
    userId: number,
    collectionId: number,
    dto: UpdateCollectionDto,
  ): Promise<Collection> {
    const collection = await this.collectionRepo.findOne({
      where: { id: collectionId, userId },
    });
    if (!collection) throw new NotFoundException('Bộ sưu tập không tìm thấy');

    if (dto.title !== undefined) collection.title = dto.title;
    if (dto.description !== undefined) collection.description = dto.description;
    if (dto.coverImage !== undefined) collection.coverImage = dto.coverImage;
    if (dto.isPublic !== undefined) collection.isPublic = dto.isPublic;

    return this.collectionRepo.save(collection);
  }

  async deleteCollection(userId: number, collectionId: number): Promise<void> {
    const collection = await this.collectionRepo.findOne({
      where: { id: collectionId, userId },
    });
    if (!collection) throw new NotFoundException('Bộ sưu tập không tìm thấy');
    await this.collectionRepo.remove(collection);
  }

  /* ===== Collection Items ===== */

  async addItem(
    userId: number,
    collectionId: number,
    savedProductId: number,
    note?: string,
  ): Promise<CollectionItem> {
    const collection = await this.collectionRepo.findOne({
      where: { id: collectionId, userId },
    });
    if (!collection) throw new NotFoundException('Bộ sưu tập không tìm thấy');

    const exists = await this.itemRepo.findOne({
      where: { collectionId, savedProductId },
    });
    if (exists) throw new ConflictException('Sản phẩm đã có trong bộ sưu tập');

    const maxOrder = await this.itemRepo
      .createQueryBuilder('ci')
      .select('MAX(ci.sort_order)', 'max')
      .where('ci.collection_id = :collectionId', { collectionId })
      .getRawOne();

    const item = this.itemRepo.create({
      collectionId,
      savedProductId,
      sortOrder: (maxOrder?.max || 0) + 1,
      note,
    });

    return this.itemRepo.save(item);
  }

  async removeItem(
    userId: number,
    collectionId: number,
    itemId: number,
  ): Promise<void> {
    const collection = await this.collectionRepo.findOne({
      where: { id: collectionId, userId },
    });
    if (!collection) throw new NotFoundException('Bộ sưu tập không tìm thấy');

    const item = await this.itemRepo.findOne({
      where: { id: itemId, collectionId },
    });
    if (!item) throw new NotFoundException('Item không tìm thấy');

    await this.itemRepo.remove(item);
  }

  /* ===== Public ===== */

  async getPublicCollection(slug: string): Promise<unknown> {
    const collection = await this.collectionRepo.findOne({
      where: { slug, isPublic: true },
      relations: ['items', 'items.savedProduct'],
    });

    if (!collection) throw new NotFoundException('Bộ sưu tập không tìm thấy');

    // Increment view count (fire & forget)
    this.collectionRepo
      .increment({ id: collection.id }, 'viewCount', 1)
      .catch(() => {});

    // Get creator info
    const creator = await this.collectionRepo.query(
      'SELECT full_name AS "fullName", avatar_url AS "avatarUrl" FROM users WHERE user_id = $1',
      [collection.userId],
    );

    if (collection.items) {
      collection.items.sort((a, b) => a.sortOrder - b.sortOrder);
    }

    return {
      ...collection,
      viewCount: collection.viewCount + 1,
      creator: creator[0] || { fullName: 'VunVen User' },
    };
  }

  /* ===== Helpers ===== */

  private generateSlug(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let slug = '';
    for (let i = 0; i < 8; i++) {
      slug += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return slug;
  }

  /* ===== Helpers for collection link gen ===== */

  async getSavedProductById(id: number): Promise<SavedProduct | null> {
    return this.savedProductRepo.findOne({ where: { id } });
  }

  async getUserRefCode(userId: number): Promise<{ refCode: string } | null> {
    const result = await this.collectionRepo.query(
      'SELECT referral_code AS "refCode" FROM users WHERE user_id = $1',
      [userId],
    );
    return result[0] || null;
  }

  async updateItemLink(
    itemId: number,
    affiliateUrl: string,
    shortUrl: string,
  ): Promise<void> {
    await this.itemRepo.update(itemId, { affiliateUrl, shortUrl });
  }
}
