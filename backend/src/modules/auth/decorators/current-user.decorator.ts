import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '@modules/users/entities/user.entity';

/**
 * Decorator to extract current user from request
 * Usage: @CurrentUser() user: User
 */
export const CurrentUser = createParamDecorator(
  (data: keyof User | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as User;

    if (data) {
      return user?.[data];
    }

    return user;
  },
);
