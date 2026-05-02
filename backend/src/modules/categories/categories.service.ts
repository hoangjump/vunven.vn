import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './entities/category.entity';

/**
 * Categories Service
 * Business logic for category management
 */
@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  /**
   * Get all active categories
   */
  async findAll(): Promise<Category[]> {
    return this.categoryRepository.find({
      where: { isActive: true },
      order: { displayOrder: 'ASC', categoryName: 'ASC' },
    });
  }

  /**
   * Find category by ID
   */
  async findById(categoryId: number): Promise<Category | null> {
    return this.categoryRepository.findOne({ where: { categoryId } });
  }

  /**
   * Find category by slug
   */
  async findBySlug(slug: string): Promise<Category | null> {
    return this.categoryRepository.findOne({ where: { slug } });
  }

  /**
   * Create a new category
   */
  async create(categoryData: Partial<Category>): Promise<Category> {
    const category = this.categoryRepository.create(categoryData);
    return this.categoryRepository.save(category);
  }

  /**
   * Update category
   */
  async update(
    categoryId: number,
    updateData: Partial<Category>,
  ): Promise<Category | null> {
    await this.categoryRepository.update(categoryId, updateData);
    return this.findById(categoryId);
  }
}
