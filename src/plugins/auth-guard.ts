import type { Elysia } from 'elysia'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { authContext, ROTAS_PUBLICAS } from './auth-context'
import { isPublicRoute } from './public-routes'

/**
 * Plugin de guarda de autenticação e autorização.
 *
 * Bloqueia requisições a qualquer rota fora de ROTAS_PUBLICAS quando:
 *  - não há sessão válida (401);
 *  - o role do usuário não está entre os permitidos (403).
 *
 * A sessão é resolvida em um único lugar — `authContext` (src/plugins/
 * auth-context.ts) — e o guard apenas aplica a política sobre o `user` já
 * injetado no contexto. Handlers que dependem da identidade usam `authContext`
 * + `exigirUsuario`/`exigirSessao`; nenhum deles consulta a sessão de novo.
 *
 * Hoje o sistema tem uma única role ('admin' — padrão). Quando novas roles
 * forem necessárias, basta passar a lista ao criar o plugin, ex.:
 * createAuthGuard(['admin', 'coordenador']).
 *
 * Com `DISABLE_AUTH=true` (env) o guard deixa de exigir sessão/role nas rotas
 * de negócio. A opção é passada explicitamente em src/index.ts — o guard não
 * lê o ambiente, o que mantém os testes herméticos. Ainda assim, rotas que
 * operam sobre "o usuário logado" continuam exigindo sessão (ver
 * `exigirUsuario`): sem identidade não há sobre quem operar.
 */
export interface AuthGuardOptions {
  /** Desliga a exigência de sessão/role. Padrão: `false`. */
  disableAuth?: boolean
}

export function createAuthGuard(
  rolesPermitidas: readonly string[] = ['admin'],
  options: AuthGuardOptions = {},
) {
  const disableAuth = options.disableAuth ?? false

  return (app: Elysia) =>
    app.use(authContext).onBeforeHandle(({ request, user }) => {
      const pathname = new URL(request.url).pathname

      if (isPublicRoute(pathname, ROTAS_PUBLICAS)) {
        return undefined
      }

      if (disableAuth) {
        return undefined
      }

      if (!user) {
        throw new AppError(
          ErrorCode.UNAUTHORIZED,
          'Autenticação necessária. Faça login para continuar.',
          HttpStatusCode.UNAUTHORIZED,
          null,
        )
      }

      if (!user.role || !rolesPermitidas.includes(user.role)) {
        throw new AppError(
          ErrorCode.FORBIDDEN,
          'Acesso negado. Você não tem permissão para acessar este recurso.',
          HttpStatusCode.FORBIDDEN,
          null,
        )
      }

      return undefined
    })
}
