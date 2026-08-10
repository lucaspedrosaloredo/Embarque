import { z } from 'zod';

/**
 * Validação das variáveis de ambiente na inicialização.
 * Se algo estiver faltando ou inválido, a API falha imediatamente com uma
 * mensagem clara — em vez de quebrar no meio de uma requisição.
 */
/**
 * Formato aceito pelo `ms` (usado pelo jsonwebtoken): número puro de segundos
 * ou número + unidade, ex.: `15m`, `7d`, `900`.
 */
const TTL_PATTERN = /^\d+\s*(ms|s|m|h|d|w|y)?$/i;
const TTL_MESSAGE = 'Use um tempo válido, ex.: 15m, 7d, 900';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET deve ter ao menos 32 caracteres'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET deve ter ao menos 32 caracteres'),
  JWT_ACCESS_TTL: z.string().regex(TTL_PATTERN, TTL_MESSAGE).default('15m'),
  JWT_REFRESH_TTL: z.string().regex(TTL_PATTERN, TTL_MESSAGE).default('7d'),

  CORS_ORIGINS: z.string().default('http://localhost:3000'),
});

export type Env = z.infer<typeof envSchema> & {
  /** CORS_ORIGINS já quebrado em lista. */
  corsOrigins: string[];
};

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Configuração de ambiente inválida:\n${details}`);
  }

  if (result.data.JWT_ACCESS_SECRET === result.data.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET e JWT_REFRESH_SECRET devem ser diferentes.');
  }

  return {
    ...result.data,
    corsOrigins: result.data.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}
