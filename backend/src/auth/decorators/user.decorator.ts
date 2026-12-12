import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { AuthUser } from '../jwt.strategy';

/** Reads the signed-in user (or one of its fields) from the request. */
export const User = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const user = ctx
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>().user;
    return field ? user?.[field] : user;
  },
);
