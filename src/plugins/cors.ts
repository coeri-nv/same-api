import type { Elysia } from 'elysia'

import { env } from '@/env'

/**
 * Origens de desenvolvimento mantidas por conveniência (frontend Next.js em
 * localhost:3000 e a própria API em 3001, com variantes 127.0.0.1). Em
 * produção, a origem do frontend entra em BETTER_AUTH_TRUSTED_ORIGINS — que
 * também alimenta a proteção CSRF do Better Auth.
 */
const ORIGENS_DEV = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
] as const

/**
 * Configuração CORS para permitir que o frontend (Next.js em localhost:3000)
 * envie requisições diretamente para a API (porta 3001), sem passar pelo
 * Next.js — contornando o limite de body de 1MB/10MB do Next.js.
 *
 * Uso no frontend:
 *   fetch('http://localhost:3001/importacoes/matriculas', {
 *     method: 'POST',
 *     body: formData,
 *   })
 *
 * Credenciais (cookies do Better Auth): as chamadas de auth devem enviar
 * `credentials: 'include'` — por isso Access-Control-Allow-Credentials.
 * localhost:3000 e localhost:3001 são same-site, então o cookie de sessão
 * (SameSite=Lax) funciona entre as portas.
 *
 * As origens permitidas vêm de BETTER_AUTH_TRUSTED_ORIGINS (mesma fonte do
 * CSRF do Better Auth) + as variantes de dev acima — evita divergência entre
 * o que o CORS aceita e o que o Better Auth considera origem confiável.
 */
export function setupCors(app: Elysia, options: { origensPermitidas?: readonly string[] } = {}) {
  const origens = new Set([
    ...(options.origensPermitidas ?? [...env.BETTER_AUTH_TRUSTED_ORIGINS, ...ORIGENS_DEV]),
  ])

  return app.onRequest(({ request, set }) => {
    const origin = request.headers.get('origin') ?? ''

    // Vary: Origin sempre presente — o cabeçalho Access-Control-Allow-Origin
    // varia conforme a origem (evita cache compartilhado servindo resposta
    // de outra origem).
    set.headers['Vary'] = 'Origin'

    if (origens.has(origin)) {
      set.headers['Access-Control-Allow-Origin'] = origin
    }

    set.headers['Access-Control-Allow-Credentials'] = 'true'
    set.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS'
    set.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Requested-With'
    set.headers['Access-Control-Max-Age'] = '86400'

    // Responder imediatamente a preflight OPTIONS
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204 })
    }

    return undefined
  })
}
