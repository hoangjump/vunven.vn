import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import {
  StaffPermission,
  STAFF_MODULES,
} from './entities/staff-permission.entity';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import * as bcrypt from 'bcrypt';

interface CreateStaffAccountDto {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role: 'staff' | 'super_admin';
  permissions?: {
    module: string;
    canRead: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  }[];
}

interface CreateStaffDto {
  userId: number;
  role: 'staff';
  permissions: {
    module: string;
    canRead: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  }[];
}

interface UpdateStaffPermissionsDto {
  permissions: {
    module: string;
    canRead: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
  }[];
}

/**
 * Admin Staff Controller
 * Manages staff users and their permissions
 */
@ApiTags('Admin - Staff Management')
@Controller('admin/staff')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminStaffController {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(StaffPermission)
    private readonly permissionRepository: Repository<StaffPermission>,
  ) {}

  /**
   * Get all staff members
   */
  @Get()
  @ApiOperation({ summary: 'Get all staff members' })
  async getAllStaff(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('role') role?: string,
  ) {
    const staffRoles = ['staff', 'super_admin'];

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .where('user.role IN (:...roles)', {
        roles: role ? [role] : staffRoles,
      })
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [staff, total] = await queryBuilder.getManyAndCount();

    // Get permissions for each staff member
    const staffWithPermissions = await Promise.all(
      staff.map(async (user) => {
        const permissions = await this.permissionRepository.find({
          where: { userId: user.userId },
        });
        return {
          userId: user.userId,
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
          permissions,
        };
      }),
    );

    return ApiResponseDto.success({
      staff: staffWithPermissions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  }

  /**
   * Get available users to promote to staff
   */
  @Get('available-users')
  @ApiOperation({ summary: 'Get users that can be promoted to staff' })
  async getAvailableUsers(
    @Query('search') search?: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: 'user' })
      .orderBy('user.fullName', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
      queryBuilder.andWhere(
        '(LOWER(user.email) LIKE LOWER(:search) OR LOWER(user.fullName) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }

    const [users, total] = await queryBuilder.getManyAndCount();

    return ApiResponseDto.success({
      users: users.map((u) => ({
        userId: u.userId,
        email: u.email,
        fullName: u.fullName,
        phone: u.phone,
        createdAt: u.createdAt,
      })),
      total,
      page,
      limit,
    });
  }

  /**
   * Create a new staff account directly
   * Admin can create staff without the user needing to register
   */
  @Post('create-account')
  @ApiOperation({ summary: 'Create a new staff account' })
  async createStaffAccount(@Body() dto: CreateStaffAccountDto) {
    // Validate required fields
    if (!dto.email || !dto.password || !dto.fullName) {
      return ApiResponseDto.error('Email, mật khẩu và họ tên là bắt buộc');
    }

    if (dto.password.length < 6) {
      return ApiResponseDto.error('Mật khẩu phải có ít nhất 6 ký tự');
    }

    const validRoles = ['staff', 'super_admin'];
    if (!validRoles.includes(dto.role)) {
      return ApiResponseDto.error('Vai trò không hợp lệ');
    }

    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (existingUser) {
      return ApiResponseDto.error('Email đã tồn tại trong hệ thống');
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(dto.password, salt);

    // Generate unique referral code
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let referralCode: string;
    let codeExists = true;
    while (codeExists) {
      referralCode = 'REF';
      for (let i = 0; i < 8; i++) {
        referralCode += characters.charAt(
          Math.floor(Math.random() * characters.length),
        );
      }
      const found = await this.userRepository.findOne({
        where: { referralCode },
      });
      codeExists = !!found;
    }

    // Create user directly
    const newUser = this.userRepository.create({
      email: dto.email.toLowerCase().trim(),
      passwordHash,
      fullName: dto.fullName.trim(),
      phone: dto.phone?.trim() || null,
      role: dto.role,
      referralCode: referralCode!,
      isVerified: true, // Staff accounts are auto-verified
    });
    const savedUser = await this.userRepository.save(newUser);

    // Create permissions if provided
    if (dto.permissions && dto.permissions.length > 0) {
      for (const perm of dto.permissions) {
        await this.permissionRepository.save({
          userId: savedUser.userId,
          module: perm.module,
          canRead: perm.canRead,
          canCreate: perm.canCreate,
          canUpdate: perm.canUpdate,
          canDelete: perm.canDelete,
        });
      }
    }

    return ApiResponseDto.success(
      {
        userId: savedUser.userId,
        email: savedUser.email,
        fullName: savedUser.fullName,
        role: savedUser.role,
      },
      'Tạo tài khoản nhân viên thành công',
    );
  }

  /**
   * Promote user to staff
   */
  @Post('promote')
  @ApiOperation({ summary: 'Promote a user to staff role' })
  async promoteToStaff(@Body() dto: CreateStaffDto) {
    const user = await this.userRepository.findOne({
      where: { userId: dto.userId },
    });

    if (!user) {
      return ApiResponseDto.error('User not found');
    }

    // Update user role
    await this.userRepository.update(dto.userId, { role: dto.role });

    // Create permissions
    for (const perm of dto.permissions) {
      await this.permissionRepository.save({
        userId: dto.userId,
        module: perm.module,
        canRead: perm.canRead,
        canCreate: perm.canCreate,
        canUpdate: perm.canUpdate,
        canDelete: perm.canDelete,
      });
    }

    return ApiResponseDto.success(
      {
        userId: dto.userId,
        role: dto.role,
      },
      'User promoted to staff successfully',
    );
  }

  /**
   * Update staff permissions
   */
  @Put(':userId/permissions')
  @ApiOperation({ summary: 'Update staff permissions' })
  async updatePermissions(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() dto: UpdateStaffPermissionsDto,
  ) {
    const user = await this.userRepository.findOne({ where: { userId } });

    if (!user) {
      return ApiResponseDto.error('User not found');
    }

    // Delete existing permissions
    await this.permissionRepository.delete({ userId });

    // Create new permissions
    for (const perm of dto.permissions) {
      await this.permissionRepository.save({
        userId,
        module: perm.module,
        canRead: perm.canRead,
        canCreate: perm.canCreate,
        canUpdate: perm.canUpdate,
        canDelete: perm.canDelete,
      });
    }

    return ApiResponseDto.success(null, 'Permissions updated successfully');
  }

  /**
   * Update staff role
   */
  @Put(':userId/role')
  @ApiOperation({ summary: 'Update staff role' })
  async updateRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { role: string },
  ) {
    const validRoles = ['user', 'staff', 'super_admin'];

    if (!validRoles.includes(body.role)) {
      return ApiResponseDto.error('Invalid role');
    }

    await this.userRepository.update(userId, { role: body.role });

    // If demoted to user, remove all permissions
    if (body.role === 'user') {
      await this.permissionRepository.delete({ userId });
    }

    return ApiResponseDto.success(null, 'Role updated successfully');
  }

  /**
   * Get current staff member's own info + permissions
   * Used by staff portal to load permissions after login
   */
  @Get('me')
  @ApiOperation({ summary: 'Get my staff info and permissions' })
  async getMyStaffInfo(@Request() req: any) {
    const userId = req.user?.userId;
    if (!userId) {
      return ApiResponseDto.error('Unauthorized');
    }

    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      return ApiResponseDto.error('User not found');
    }

    const staffRoles = ['staff', 'super_admin'];
    if (!staffRoles.includes(user.role)) {
      return ApiResponseDto.error('Not a staff member');
    }

    const permissions = await this.permissionRepository.find({
      where: { userId },
    });

    return ApiResponseDto.success({
      userId: user.userId,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      permissions,
    });
  }

  /**
   * Get available modules
   */
  @Get('config/modules')
  @ApiOperation({ summary: 'Get available modules for permissions' })
  async getModules() {
    const modules = [
      { key: STAFF_MODULES.CMS_POSTS, label: 'Bài viết', group: 'CMS' },
      { key: STAFF_MODULES.CMS_CAREERS, label: 'Tuyển dụng', group: 'CMS' },
      { key: STAFF_MODULES.CMS_CONTACTS, label: 'Liên hệ', group: 'CMS' },
      { key: STAFF_MODULES.CMS_PARTNERSHIPS, label: 'Đối tác', group: 'CMS' },
      { key: STAFF_MODULES.CMS_FAQS, label: 'FAQ', group: 'CMS' },
      { key: STAFF_MODULES.SOCIAL_FEED, label: 'Social Feed', group: 'Social' },
      { key: STAFF_MODULES.CHAT_ZONES, label: 'Chat Zones', group: 'Social' },
      {
        key: STAFF_MODULES.MODERATION,
        label: 'Moderation Queue',
        group: 'Operations',
      },
      {
        key: STAFF_MODULES.SUPPORT_TICKETS,
        label: 'Support Tickets',
        group: 'Operations',
      },
      {
        key: STAFF_MODULES.USER_RISK,
        label: 'User Risk',
        group: 'Operations',
      },
      {
        key: STAFF_MODULES.SECURITY_READ,
        label: 'Security Read',
        group: 'Operations',
      },
      {
        key: STAFF_MODULES.PRIVACY_READ,
        label: 'Privacy Read',
        group: 'Operations',
      },
      // Bot modules
      {
        key: STAFF_MODULES.BOT_CONVERTER,
        label: 'Bot Chuyển Đổi Link',
        group: 'Bot',
      },
      {
        key: STAFF_MODULES.TELEGRAM_OPS,
        label: 'Telegram Ops',
        group: 'Bot',
      },
      {
        key: STAFF_MODULES.COMMUNITY_POST,
        label: 'Tạo bài cộng đồng',
        group: 'Bot',
      },
      {
        key: STAFF_MODULES.COMMUNITY_POST_PUSH,
        label: 'Push bài cộng đồng',
        group: 'Bot',
      },
      {
        key: STAFF_MODULES.ANNOUNCEMENT,
        label: 'Tạo thông báo hệ thống',
        group: 'Bot',
      },
      {
        key: STAFF_MODULES.ANNOUNCEMENT_PUSH,
        label: 'Push thông báo hệ thống',
        group: 'Bot',
      },
    ];

    return ApiResponseDto.success({ modules });
  }

  /**
   * Get staff member details
   */
  @Get(':userId')
  @ApiOperation({ summary: 'Get staff member details' })
  async getStaffDetails(@Param('userId', ParseIntPipe) userId: number) {
    const user = await this.userRepository.findOne({ where: { userId } });

    if (!user) {
      return ApiResponseDto.error('User not found');
    }

    const permissions = await this.permissionRepository.find({
      where: { userId },
    });

    return ApiResponseDto.success({
      userId: user.userId,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      permissions,
    });
  }

  /**
   * Demote staff to regular user
   */
  @Delete(':userId/demote')
  @ApiOperation({ summary: 'Demote staff to regular user' })
  async demoteStaff(@Param('userId', ParseIntPipe) userId: number) {
    const user = await this.userRepository.findOne({ where: { userId } });

    if (!user) {
      return ApiResponseDto.error('User not found');
    }

    if (user.role === 'super_admin') {
      return ApiResponseDto.error('Cannot demote super admin');
    }

    // Update to regular user
    await this.userRepository.update(userId, { role: 'user' });

    // Remove all permissions
    await this.permissionRepository.delete({ userId });

    return ApiResponseDto.success(null, 'Staff demoted successfully');
  }
}
