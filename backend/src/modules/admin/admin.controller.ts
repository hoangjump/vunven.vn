import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Request,
  Body,
  UseGuards,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  applyDecorators,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { CashbackService } from '@modules/cashback/cashback.service';
import { WithdrawalService } from '@modules/withdrawal/withdrawal.service';
import { BankAccountsService } from '@modules/bank-accounts/bank-accounts.service';
import { MediaService } from '@modules/media/media.service';
import {
  CreateBankAccountDto,
  UpdateBankAccountDto,
} from '@modules/bank-accounts/dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import {
  ApiResponseDto,
  PaginatedResponseDto,
  PaginationDto,
} from '@common/dto';
import { TransactionStatus, WithdrawalStatus } from '@common/interfaces';
import { GetTransactionsDto } from './dto/get-transactions.dto';
import { MfaGuard } from '@modules/security/guards/mfa.guard';
import { RequireMfa } from '@modules/security/guards/mfa.guard';

/**
 * Admin Controller
 * Handles admin operations
 */
@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly cashbackService: CashbackService,
    private readonly withdrawalService: WithdrawalService,
    private readonly bankAccountsService: BankAccountsService,
    private readonly mediaService: MediaService,
  ) {}

  /**
   * Get dashboard stats
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get admin dashboard stats' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics' })
  async getStats(): Promise<ApiResponseDto<unknown>> {
    const stats = await this.adminService.getDashboardStats();
    return ApiResponseDto.success(stats);
  }

  /**
   * Get system status (for Settings page)
   */
  @Get('system-status')
  @ApiOperation({ summary: 'Get system status for admin settings' })
  @ApiResponse({ status: 200, description: 'System status info' })
  async getSystemStatus(): Promise<ApiResponseDto<unknown>> {
    const status = await this.adminService.getSystemStatus();
    return ApiResponseDto.success(status);
  }

  /**
   * Re-register all Telegram bot webhooks
   */
  @Post('re-register-webhooks')
  @ApiOperation({
    summary: 'Re-register all Telegram bot webhooks with Telegram API',
  })
  @ApiResponse({ status: 200, description: 'Re-registration results' })
  async reRegisterWebhooks(): Promise<ApiResponseDto<unknown>> {
    const result = await this.adminService.reRegisterWebhooks();
    return ApiResponseDto.success(result);
  }

  /**
   * Get all users
   */
  @Get('users')
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({ status: 200, description: 'List of users' })
  async getUsers(
    @Query() pagination: PaginationDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<unknown>>> {
    const { users, total } = await this.adminService.getUsers(
      pagination.page,
      pagination.limit,
    );
    const result = PaginatedResponseDto.create(
      users,
      total,
      pagination.page,
      pagination.limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get all transactions
   */
  @Get('transactions')
  @ApiOperation({ summary: 'Get all transactions' })
  @ApiResponse({ status: 200, description: 'List of transactions' })
  async getTransactions(
    @Query() query: GetTransactionsDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<unknown>>> {
    const { transactions, total } = await this.adminService.getTransactions(
      query.page,
      query.limit,
      query.status,
    );
    const result = PaginatedResponseDto.create(
      transactions,
      total,
      query.page,
      query.limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get transaction detail
   */
  @Get('transactions/:id')
  @ApiOperation({ summary: 'Get transaction detail with Shopee data' })
  @ApiResponse({ status: 200, description: 'Transaction detail' })
  async getTransactionDetail(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const detail = await this.adminService.getTransactionDetail(id);
    return ApiResponseDto.success(detail);
  }

  /**
   * Approve transaction
   */
  @Put('transactions/:id/approve')
  @ApiOperation({ summary: 'Approve a transaction' })
  @ApiResponse({ status: 200, description: 'Transaction approved' })
  async approveTransaction(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const transaction = await this.cashbackService.approveTransaction(id);
    return ApiResponseDto.success(transaction, 'Transaction approved');
  }

  /**
   * Confirm transaction
   */
  @Put('transactions/:id/confirm')
  @ApiOperation({ summary: 'Confirm a transaction' })
  @ApiResponse({ status: 200, description: 'Transaction confirmed' })
  async confirmTransaction(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const transaction = await this.cashbackService.confirmTransaction(id);
    return ApiResponseDto.success(transaction, 'Transaction confirmed');
  }

  /**
   * Reject transaction
   */
  @Put('transactions/:id/reject')
  @ApiOperation({ summary: 'Reject a transaction' })
  @ApiResponse({ status: 200, description: 'Transaction rejected' })
  async rejectTransaction(
    @Param('id', ParseIntPipe) id: number,
    @Body('reason') reason: string,
  ): Promise<ApiResponseDto<unknown>> {
    const transaction = await this.cashbackService.rejectTransaction(
      id,
      reason,
    );
    return ApiResponseDto.success(transaction, 'Transaction rejected');
  }

  /**
   * Revoke approved transaction (deducts hạt gạo back from user)
   */
  @Put('transactions/:id/revoke')
  @RequireMfa()
  @ApiOperation({ summary: 'Revoke an approved transaction' })
  @ApiResponse({ status: 200, description: 'Transaction revoked' })
  async revokeTransaction(
    @Param('id', ParseIntPipe) id: number,
    @Body('reason') reason: string,
  ): Promise<ApiResponseDto<unknown>> {
    const transaction = await this.cashbackService.revokeTransaction(
      id,
      reason || 'Admin thu hồi',
    );
    return ApiResponseDto.success(transaction, 'Transaction revoked');
  }

  /**
   * Get all withdrawals
   */
  @Get('withdrawals')
  @ApiOperation({ summary: 'Get all withdrawals' })
  @ApiResponse({ status: 200, description: 'List of withdrawals' })
  async getWithdrawals(
    @Query() pagination: PaginationDto,
    @Query('status') status?: WithdrawalStatus,
  ): Promise<ApiResponseDto<PaginatedResponseDto<unknown>>> {
    const { withdrawals, total } = await this.adminService.getWithdrawals(
      pagination.page,
      pagination.limit,
      status,
    );
    const result = PaginatedResponseDto.create(
      withdrawals,
      total,
      pagination.page,
      pagination.limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Process withdrawal
   */
  @Put('withdrawals/:id/process')
  @ApiOperation({ summary: 'Process a withdrawal' })
  @ApiResponse({ status: 200, description: 'Withdrawal processing' })
  async processWithdrawal(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const withdrawal = await this.withdrawalService.processWithdrawal(id);
    return ApiResponseDto.success(withdrawal, 'Withdrawal processing');
  }

  /**
   * Complete withdrawal
   */
  @Put('withdrawals/:id/complete')
  @ApiOperation({ summary: 'Complete a withdrawal' })
  @ApiResponse({ status: 200, description: 'Withdrawal completed' })
  async completeWithdrawal(
    @Param('id', ParseIntPipe) id: number,
    @Body('note') note?: string,
  ): Promise<ApiResponseDto<unknown>> {
    const withdrawal = await this.withdrawalService.completeWithdrawal(
      id,
      note,
    );
    return ApiResponseDto.success(withdrawal, 'Withdrawal completed');
  }

  /**
   * Reject withdrawal
   */
  @Put('withdrawals/:id/reject')
  @ApiOperation({ summary: 'Reject a withdrawal' })
  @ApiResponse({ status: 200, description: 'Withdrawal rejected' })
  async rejectWithdrawal(
    @Param('id', ParseIntPipe) id: number,
    @Body('reason') reason: string,
  ): Promise<ApiResponseDto<unknown>> {
    const withdrawal = await this.withdrawalService.rejectWithdrawal(
      id,
      reason,
    );
    return ApiResponseDto.success(withdrawal, 'Withdrawal rejected');
  }

  // ═══════════════════════════════════════════════
  // USER MANAGEMENT ENDPOINTS
  // ═══════════════════════════════════════════════

  /**
   * Get user by ID
   */
  @Get('users/:id')
  @ApiOperation({ summary: 'Get user detail' })
  @ApiResponse({ status: 200, description: 'User detail' })
  async getUserById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.getUserById(id);
    // Admin needs social login info that toJSON() strips out
    const userData = {
      ...user.toJSON(),
      googleId: user.googleId || null,
      facebookId: user.facebookId || null,
      bankName: user.bankName || null,
      bankAccountNumber: user.bankAccountNumber || null,
      bankAccountName: user.bankAccountName || null,
    };
    return ApiResponseDto.success(userData);
  }

  /**
   * Update user info
   */
  @Put('users/:id')
  @ApiOperation({ summary: 'Update user info' })
  @ApiResponse({ status: 200, description: 'User updated' })
  async updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    data: {
      fullName?: string;
      email?: string;
      phone?: string;
      isVerified?: boolean;
      avatar?: string;
    },
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.updateUserInfo(id, data);
    return ApiResponseDto.success(user, 'Cập nhật thông tin thành công');
  }

  /**
   * Upload avatar for a user (admin)
   */
  @Post('users/:id/avatar')
  @ApiOperation({ summary: 'Upload avatar for user' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  @ApiResponse({ status: 200, description: 'Avatar uploaded' })
  async uploadUserAvatar(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ApiResponseDto<unknown>> {
    // Verify user exists
    await this.adminService.getUserById(id);
    // Upload via media service
    const media = await this.mediaService.uploadAvatar(file, id);
    // Update user avatar field
    await this.adminService.updateUserAvatar(id, media.originalUrl);
    return ApiResponseDto.success(
      {
        url: media.originalUrl,
        variants: media.variants,
      },
      'Cập nhật ảnh đại diện thành công',
    );
  }

  /**
   * Remove avatar for a user (admin)
   */
  @Delete('users/:id/avatar')
  @ApiOperation({ summary: 'Remove avatar for user' })
  @ApiResponse({ status: 200, description: 'Avatar removed' })
  async removeUserAvatar(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    await this.adminService.updateUserAvatar(id, null);
    return ApiResponseDto.success(null, 'Đã xoá ảnh đại diện');
  }

  /**
   * Delete user
   */
  @Delete('users/:id')
  @RequireMfa()
  @ApiOperation({ summary: 'Delete user' })
  @ApiResponse({ status: 200, description: 'User deleted' })
  async deleteUser(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    await this.adminService.deleteUser(id);
    return ApiResponseDto.success(null, 'Xoá tài khoản thành công');
  }

  /**
   * Adjust user balance
   */
  @Put('users/:id/balance')
  @RequireMfa()
  @ApiOperation({ summary: 'Adjust user balance' })
  @ApiResponse({ status: 200, description: 'Balance adjusted' })
  async adjustBalance(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: { amount: number; reason: string },
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.adjustBalance(
      id,
      data.amount,
      data.reason,
    );
    return ApiResponseDto.success(user, 'Điều chỉnh số dư thành công');
  }

  /**
   * Change user role
   */
  @Put('users/:id/role')
  @RequireMfa()
  @ApiOperation({ summary: 'Change user role' })
  @ApiResponse({ status: 200, description: 'Role changed' })
  async changeRole(
    @Param('id', ParseIntPipe) id: number,
    @Body('role') role: string,
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.changeUserRole(id, role);
    return ApiResponseDto.success(user, 'Thay đổi quyền thành công');
  }

  /**
   * Change user rank
   */
  @Put('users/:id/rank')
  @ApiOperation({ summary: 'Change user rank' })
  @ApiResponse({ status: 200, description: 'Rank changed' })
  async changeRank(
    @Param('id', ParseIntPipe) id: number,
    @Body('rankCode') rankCode: string,
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.changeUserRank(id, rankCode);
    return ApiResponseDto.success(user, 'Thay đổi hạng thành công');
  }

  @Put('users/:id/account-status')
  @RequireMfa()
  @ApiOperation({ summary: 'Update user account lifecycle status' })
  @ApiResponse({ status: 200, description: 'Account status updated' })
  async updateAccountStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    data: {
      status: 'active' | 'deletion_scheduled' | 'deleted';
      reason?: string;
    },
    @Request() req: any,
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.updateUserAccountStatus(
      id,
      data.status,
      data.reason,
      req.user.userId,
    );
    return ApiResponseDto.success(user, 'Cập nhật trạng thái tài khoản thành công');
  }

  @Post('users/:id/cancel-deletion')
  @RequireMfa()
  @ApiOperation({ summary: 'Cancel scheduled account deletion' })
  @ApiResponse({ status: 200, description: 'Account deletion cancelled' })
  async cancelAccountDeletion(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: any,
  ): Promise<ApiResponseDto<unknown>> {
    const user = await this.adminService.cancelUserDeletion(id, req.user.userId);
    return ApiResponseDto.success(user, 'Đã huỷ lịch xoá tài khoản');
  }

  /**
   * Reset user password
   */
  @Put('users/:id/password')
  @RequireMfa()
  @ApiOperation({ summary: 'Reset user password' })
  @ApiResponse({ status: 200, description: 'Password reset' })
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body('newPassword') newPassword: string,
  ): Promise<ApiResponseDto<unknown>> {
    await this.adminService.resetPassword(id, newPassword);
    return ApiResponseDto.success(null, 'Đặt lại mật khẩu thành công');
  }

  /**
   * Get user's transactions
   */
  @Get('users/:id/transactions')
  @ApiOperation({ summary: 'Get user transactions' })
  @ApiResponse({ status: 200, description: 'User transactions' })
  async getUserTransactions(
    @Param('id', ParseIntPipe) id: number,
    @Query() pagination: PaginationDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<unknown>>> {
    const { transactions, total } = await this.adminService.getUserTransactions(
      id,
      pagination.page,
      pagination.limit,
    );
    const result = PaginatedResponseDto.create(
      transactions,
      total,
      pagination.page,
      pagination.limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Update a specific transaction
   */
  @Put('transactions/:id/update')
  @ApiOperation({ summary: 'Update transaction details' })
  @ApiResponse({ status: 200, description: 'Transaction updated' })
  async updateTransaction(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    data: {
      status?: string;
      cashbackAmount?: number;
      orderAmount?: number;
      note?: string;
    },
  ): Promise<ApiResponseDto<unknown>> {
    const tx = await this.adminService.updateTransaction(id, data);
    return ApiResponseDto.success(tx, 'Cập nhật giao dịch thành công');
  }

  // ═══════════════════════════════════════════════
  // USER BANK ACCOUNTS MANAGEMENT
  // ═══════════════════════════════════════════════

  /**
   * Get all bank accounts for a user
   */
  @Get('users/:id/bank-accounts')
  @ApiOperation({ summary: 'Get user bank accounts' })
  @ApiResponse({ status: 200, description: 'List of bank accounts' })
  async getUserBankAccounts(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const accounts = await this.bankAccountsService.getByUserId(id);
    return ApiResponseDto.success(accounts);
  }

  /**
   * Create a bank account for a user (admin)
   */
  @Post('users/:id/bank-accounts')
  @ApiOperation({ summary: 'Create bank account for user' })
  @ApiResponse({ status: 201, description: 'Bank account created' })
  async createUserBankAccount(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateBankAccountDto,
  ): Promise<ApiResponseDto<unknown>> {
    const account = await this.bankAccountsService.create(id, dto);
    return ApiResponseDto.success(
      account,
      'Tạo tài khoản ngân hàng thành công',
    );
  }

  /**
   * Update a bank account for a user (admin)
   */
  @Put('users/:userId/bank-accounts/:bankAccountId')
  @ApiOperation({ summary: 'Update user bank account' })
  @ApiResponse({ status: 200, description: 'Bank account updated' })
  async updateUserBankAccount(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('bankAccountId', ParseIntPipe) bankAccountId: number,
    @Body() dto: UpdateBankAccountDto,
  ): Promise<ApiResponseDto<unknown>> {
    const account = await this.bankAccountsService.update(
      bankAccountId,
      userId,
      dto,
    );
    return ApiResponseDto.success(
      account,
      'Cập nhật tài khoản ngân hàng thành công',
    );
  }

  /**
   * Delete a bank account for a user (admin)
   */
  @Delete('users/:userId/bank-accounts/:bankAccountId')
  @ApiOperation({ summary: 'Delete user bank account' })
  @ApiResponse({ status: 200, description: 'Bank account deleted' })
  async deleteUserBankAccount(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('bankAccountId', ParseIntPipe) bankAccountId: number,
  ): Promise<ApiResponseDto<unknown>> {
    await this.bankAccountsService.delete(bankAccountId, userId);
    return ApiResponseDto.success(null, 'Xoá tài khoản ngân hàng thành công');
  }

  /**
   * Set default bank account for a user (admin)
   */
  @Put('users/:userId/bank-accounts/:bankAccountId/set-default')
  @ApiOperation({ summary: 'Set default bank account for user' })
  @ApiResponse({ status: 200, description: 'Bank account set as default' })
  async setDefaultUserBankAccount(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('bankAccountId', ParseIntPipe) bankAccountId: number,
  ): Promise<ApiResponseDto<unknown>> {
    const account = await this.bankAccountsService.setDefault(
      bankAccountId,
      userId,
    );
    return ApiResponseDto.success(account, 'Đặt tài khoản mặc định thành công');
  }
}
