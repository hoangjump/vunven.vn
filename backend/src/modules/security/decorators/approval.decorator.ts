import { SetMetadata } from '@nestjs/common';

export const APPROVAL_REQUIRED_KEY = 'approvalRequired';

export interface ApprovalRequiredOptions {
  workflowType: string;
  threshold?: number;
  always?: boolean;
}

/**
 * Decorator to mark routes that require approval (4-eye principle)
 *
 * @example
 * @RequireApproval({ workflowType: 'large_balance_adjustment', threshold: 1000000 })
 * @Put('users/:id/balance')
 * async adjustBalance(@Param('id') id: number, @Body() dto: AdjustBalanceDto) {
 *   // This action requires approval if amount > 1,000,000 VND
 * }
 */
export const RequireApproval = (options: ApprovalRequiredOptions) => {
  return SetMetadata(APPROVAL_REQUIRED_KEY, options);
};
