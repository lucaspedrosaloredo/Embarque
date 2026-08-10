import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import type { Request } from 'express';
import type { RequestUser } from '../types/request-user';

/** Injeta o usuário autenticado (populado pela `JwtStrategy`) no handler. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestUser => {
    const request = context.switchToHttp().getRequest<Request & { user?: RequestUser }>();
    if (!request.user) {
      throw new Error('CurrentUser usado em rota sem autenticação.');
    }
    return request.user;
  },
);
