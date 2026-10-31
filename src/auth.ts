import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'

import { db } from '@/database/client'
import { account, session, user, verification } from '@/database/schema'
import { env } from '@/env'

/**
 * Instância do Better Auth — autenticação (login/logout/sessão) da API.
 *
 * - E-mail e senha como provedor (sign-up desabilitado; o primeiro admin é
 *   criado via `bun run auth:criar-admin`).
 * - Campo `role` na tabela user: hoje existe apenas a role 'admin' (padrão),
 *   mas o modelo já aceita outras roles no futuro (ex.: 'coordenador').
 * - Rotas montadas em `/api/auth/*` via `src/plugins/auth.ts`.
 *
 * Rate limiting: por padrão o Better Auth só ativa em produção; aqui é
 * habilitado explicitamente em todos os ambientes (exceto test) com uma regra
 * própria para o login por e-mail (10 tentativas/minuto — teto GLOBAL, ver
 * nota em src/index.ts). O storage é em memória (por instância) — se houver
 * múltiplas instâncias no futuro, migrar para secondaryStorage (ex.: Redis)
 * para compartilhar os buckets.
 *
 * Sessão: configuração explícita (antes dependia dos defaults do Better
 * Auth 1.6.29; foi fixada em config para blindar contra mudança silenciosa
 * de default em upgrades da lib). "Lembrar" (rememberMe: true) → 7 dias (expiresIn) com
 * renovação deslizante a cada 1 dia (updateAge); sem "lembrar" → 24h fixas
 * e cookie de sessão do navegador (comportamento interno da lib,
 * rememberMe === false — não configurável; ver createSession em
 * dist/db/internal-adapter.mjs). Documentado aqui para não ser confundido
 * com ausência de expiração.
 *
 * IP do cliente: o rate limit confia no header X-Forwarded-For apenas quando
 * a conexão veio de um proxy de confiança (loopback — proxy do Next.js em
 * dev). O rate limiter do Elysia (src/plugins/rate-limiter.ts) usa o IP do
 * socket, que o cliente não consegue falsificar.
 */
export const auth = betterAuth({
  advanced: {
    ipAddress: {
      // Só aceita X-Forwarded-For vindo de proxy de confiança (loopback).
      // Clientes diretos não conseguem mais burlar o rate limit do Better
      // Auth com um header falso.
      trustedProxies: ['127.0.0.1', '::1', '::ffff:127.0.0.1'],
    },
  },
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: { account, session, user, verification },
  }),
  emailAndPassword: {
    disableSignUp: true,
    enabled: true,
    minPasswordLength: 8,
  },
  rateLimit: {
    customRules: {
      '/sign-in/email': { max: 10, window: 60 },
    },
    enabled: env.NODE_ENV !== 'test',
    max: 100,
    window: 60,
  },
  secret: env.BETTER_AUTH_SECRET,
  session: {
    // 7 dias de duração total da sessão (padrão até 1.6.29), renovada
    // deslizantemente enquanto houver uso a cada updateAge.
    expiresIn: 604800,
    // Renovação deslizante a cada 1 dia de uso.
    updateAge: 86400,
  },
  trustedOrigins: env.BETTER_AUTH_TRUSTED_ORIGINS,
  user: {
    additionalFields: {
      role: {
        defaultValue: 'admin',
        input: false,
        required: false,
        type: 'string',
      },
    },
  },
})
