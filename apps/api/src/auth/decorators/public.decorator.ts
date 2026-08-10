import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'embarque:isPublic';

/**
 * Libera a rota do `JwtAuthGuard` global.
 * Use com parcimônia — o padrão do sistema é exigir autenticação.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
