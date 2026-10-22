import { Elysia } from 'elysia'

import { auth } from '@/auth'
import { isDatabaseUnavailable } from '@/database/errors'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { markDbUnhealthy } from './db-guard'
import { isPublicRoute } from './public-routes'

// Rotas que não exigem autenticação.
// /convites/aceitar é público de propósito: o convidado ainda não tem conta —
// a segurança fica no token (256 bits, hash no banco) + rate limit específico
// (5/min em index.ts) e a resposta genérica de convite inválido.
export const ROTAS_PUBLICAS = [
  '/api/auth',
  '/convites/aceitar',
  '/convites/pendente',
  '/docs',
  '/health',
] as const

export type SessaoAutenticada = SessaoResolvida['session']

export type UsuarioAutenticado = SessaoResolvida['user']
type SessaoResolvida = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>

/**
 * Ponto ÚNICO de resolução da sessão.
 *
 * Resolve a sessão uma vez por requisição e injeta `user`/`session` no
 * contexto (ou `null` quando não há sessão). O guard só decide se a ausência
 * de sessão bloqueia a requisição; os handlers nunca chamam
 * `auth.api.getSession` por conta própria.
 *
 * - Rotas públicas não consultam o banco — o resultado é `null`.
 * - Mesmo com `DISABLE_AUTH=true` a sessão é resolvida quando existe: assim
 *   rotas que dependem da identidade (ex.: `/perfil`) continuam funcionando
 *   para quem estiver logado.
 *
 * Banco fora do ar: a checagem do DbGuard é cacheada por 5s, então uma queda
 * pode acontecer entre a checagem e a leitura da sessão. Nesse caso o Better
 * Auth loga `INTERNAL_SERVER_ERROR` com a stack inteira do driver e a resposta
 * vira um 500 genérico — enganoso, porque a requisição não estava errada, o
 * banco é que não estava atendendo. Aqui o erro é traduzido para o 503 padrão
 * (`DATABASE_UNAVAILABLE`) e o cache de saúde é invalidado, para que as
 * próximas requisições sejam bloqueadas na hora em vez de estourar de novo.
 *
 * `as: 'global'` + `name` garantem que o plugin seja montado uma única vez,
 * mesmo sendo usado pelo guard e pelos módulos de rota.
 */
export const authContext = new Elysia({ name: 'auth-context' }).resolve(
  { as: 'global' },
  async ({ request }) => {
    const pathname = new URL(request.url).pathname

    if (isPublicRoute(pathname, ROTAS_PUBLICAS)) {
      return { session: null, user: null }
    }

    let sessao: null | SessaoResolvida
    try {
      sessao = await auth.api.getSession({ headers: request.headers })
    } catch (error) {
      if (!isDatabaseUnavailable(error)) {
        throw error
      }

      markDbUnhealthy()

      throw new AppError(
        ErrorCode.DATABASE_UNAVAILABLE,
        'Banco de dados indisponível. Tente novamente em instantes.',
        HttpStatusCode.SERVICE_UNAVAILABLE,
        null,
      )
    }

    return {
      session: sessao?.session ?? null,
      user: sessao?.user ?? null,
    }
  },
)

/** Mesma regra de `exigirUsuario`, para operações que precisam do token atual. */
export function exigirSessao(session: null | SessaoAutenticada): SessaoAutenticada {
  if (!session) {
    throw new AppError(
      ErrorCode.UNAUTHORIZED,
      'Autenticação necessária. Faça login para continuar.',
      HttpStatusCode.UNAUTHORIZED,
      null,
    )
  }

  return session
}

/**
 * Identidade obrigatória para operações que agem "em nome do usuário logado"
 * (perfil, criação de convite, exclusão de usuário).
 *
 * Esta é a única regra de exigência de identidade: quem precisa saber de quem
 * se trata usa este helper. Ela continua valendo com `DISABLE_AUTH=true`,
 * porque sem sessão não existe usuário sobre o qual operar.
 */
export function exigirUsuario(user: null | UsuarioAutenticado): UsuarioAutenticado {
  if (!user) {
    throw new AppError(
      ErrorCode.UNAUTHORIZED,
      'Autenticação necessária. Faça login para continuar.',
      HttpStatusCode.UNAUTHORIZED,
      null,
    )
  }

  return user
}
