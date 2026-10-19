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
 */
export const authPlugin = new Elysia({ name: 'auth' })
  .onBeforeHandle(({ request }) => {
    const pathname = new URL(request.url).pathname

    if (ROTAS_BLOQUEADAS.has(pathname)) {
      throw new AppError(ErrorCode.NOT_FOUND, 'Rota não encontrada', HttpStatusCode.NOT_FOUND, null)
    }
  })
  .mount(auth.handler)
