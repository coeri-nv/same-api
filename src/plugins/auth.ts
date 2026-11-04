import { Elysia } from 'elysia'

import { auth } from '@/auth'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

/**
 * Endpoints nativos do Better Auth desabilitados de propósito.
 *
 * A troca de senha deve passar por `POST /perfil/senha` (valida a senha
 * atual e revoga as outras sessões) e a edição de perfil por `PUT /perfil`
 * (sanitização + lista fechada de roles). Os nativos respondem 404 — a
 * mesma resposta de uma rota inexistente, sem revelar que existem.
 */
const ROTAS_BLOQUEADAS = new Set(['/api/auth/change-password', '/api/auth/update-user'])

/**
 * Plugin do Elysia para o Better Auth:
 *
 * Monta o handler do Better Auth em `/api/auth/*` — endpoints de login,
 * logout, sessão, etc. (config em src/auth.ts).
 *
 * A resolução da sessão das rotas de negócio fica em um único ponto:
 * `authContext` (src/plugins/auth-context.ts), consumido pelo guard global.
 *
 * Por que rotas `.all()` em vez de `mount(auth.handler)`: o mount sem caminho
 * registra `ALL /*` — um wildcard que captura QUALQUER rota não encontrada e
 * repassa ao Better Auth, que responde 404 com corpo vazio. Ou seja, uma
 * requisição a /estudante (rota errada) saía sem o envelope JSON do
 * setupErrorHandler (e sem passar pelo rate limit de erros). Com as rotas
 * explícitas, rota fora de /api/auth cai no 404 JSON padronizado, e dentro
 * de /api/auth o handler recebe o caminho COMPLETO (com o prefixo) — como
 * o mount sem caminho fazia — porque o Better Auth roteia pelos endpoints
 * do basePath dele ("/api/auth", derivado de BETTER_AUTH_URL).
 */
const ROTAS_AUTH = '/api/auth'

export const authPlugin = new Elysia({ name: 'auth' })
  .onBeforeHandle(({ request }) => {
    const pathname = new URL(request.url).pathname

    if (ROTAS_BLOQUEADAS.has(pathname)) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Rota não encontrada', HttpStatusCode.NOT_FOUND, null)
    }
  })
  // parse 'none': o Better Auth lê o corpo diretamente do Request — o parse
  // do Elysia consumiria o stream antes; o handler devolve o Response cru e
  // ele é repassado como está (cookies, headers e status originais)
  .all(`${ROTAS_AUTH}/*`, ({ request }) => auth.handler(request), { parse: 'none' })
  .all(ROTAS_AUTH, ({ request }) => auth.handler(request), { parse: 'none' })
