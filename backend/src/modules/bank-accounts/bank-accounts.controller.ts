import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { BankAccountsService } from './bank-accounts.service';
import { CreateBankAccountDto, UpdateBankAccountDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import { ApiResponseDto } from '@common/dto';
import { BankAccount } from './entities/bank-account.entity';

/**
 * Bank Accounts Controller
 * Handles bank account management endpoints
 */
@ApiTags('bank-accounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bank-accounts')
export class BankAccountsController {
  constructor(private readonly bankAccountsService: BankAccountsService) {}

  /**
   * Get all bank accounts for current user
   */
  @Get()
  @ApiOperation({ summary: 'Get all bank accounts for current user' })
  @ApiResponse({ status: 200, description: 'List of bank accounts' })
  async getMyBankAccounts(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<BankAccount[]>> {
    const accounts = await this.bankAccountsService.getByUserId(user.userId);
    return ApiResponseDto.success(accounts);
  }

  /**
   * Get a specific bank account by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get bank account by ID' })
  @ApiParam({ name: 'id', description: 'Bank account ID' })
  @ApiResponse({ status: 200, description: 'Bank account details' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async getBankAccount(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<BankAccount>> {
    const account = await this.bankAccountsService.getById(id, user.userId);
    return ApiResponseDto.success(account);
  }

  /**
   * Create a new bank account
   */
  @Post()
  @ApiOperation({ summary: 'Create a new bank account' })
  @ApiResponse({ status: 201, description: 'Bank account created' })
  @ApiResponse({ status: 400, description: 'Invalid input or limit reached' })
  async createBankAccount(
    @Body() dto: CreateBankAccountDto,
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<BankAccount>> {
    const account = await this.bankAccountsService.create(user.userId, dto);
    return ApiResponseDto.success(account, 'Bank account created successfully');
  }

  /**
   * Update a bank account
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update a bank account' })
  @ApiParam({ name: 'id', description: 'Bank account ID' })
  @ApiResponse({ status: 200, description: 'Bank account updated' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async updateBankAccount(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBankAccountDto,
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<BankAccount>> {
    const account = await this.bankAccountsService.update(id, user.userId, dto);
    return ApiResponseDto.success(account, 'Bank account updated successfully');
  }

  /**
   * Partial update a bank account (PATCH)
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Partial update a bank account' })
  @ApiParam({ name: 'id', description: 'Bank account ID' })
  @ApiResponse({ status: 200, description: 'Bank account updated' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async patchBankAccount(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBankAccountDto,
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<BankAccount>> {
    const account = await this.bankAccountsService.update(id, user.userId, dto);
    return ApiResponseDto.success(account, 'Bank account updated successfully');
  }

  /**
   * Delete a bank account
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a bank account' })
  @ApiParam({ name: 'id', description: 'Bank account ID' })
  @ApiResponse({ status: 200, description: 'Bank account deleted' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async deleteBankAccount(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<null>> {
    await this.bankAccountsService.delete(id, user.userId);
    return ApiResponseDto.success(null, 'Bank account deleted successfully');
  }

  /**
   * Set a bank account as default
   */
  @Post(':id/set-default')
  @ApiOperation({ summary: 'Set a bank account as default' })
  @ApiParam({ name: 'id', description: 'Bank account ID' })
  @ApiResponse({ status: 200, description: 'Bank account set as default' })
  @ApiResponse({ status: 404, description: 'Bank account not found' })
  async setDefaultBankAccount(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<BankAccount>> {
    const account = await this.bankAccountsService.setDefault(id, user.userId);
    return ApiResponseDto.success(account, 'Bank account set as default');
  }
}
