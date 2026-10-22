import type { Elysia } from 'elysia'

import { db } from '@/database/client'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'
import { isProcessing } from '@/modules/health/processing'

import { isPublicRoute } from './public-routes'

const HEALTH_CHECK_INTERVAL_MS = 5_000

type DbStatus = 'healthy' | 'unhealthy' | 'unknown'

let cachedStatus: DbStatus = 'unknown'
let lastCheck = 0

/**
 * Invalida o cache de saúde: chamado por quem executou uma query de verdade e
 * descobriu que o banco caiu. Sem isso, um banco que morre logo depois de um
 * `SELECT 1` bem-sucedido continuaria "saudável" por até 5s — janela em que
 * as requisições passam pelo guard e estouram 500 com stack do driver.
 */
export function markDbUnhealthy() {
  cachedStatus = 'unhealthy'
  lastCheck = Date.now()
}

async function checkDb(): Promise<DbStatus> {
  const now = Date.now()
  if (now - lastCheck < HEALTH_CHECK_INTERVAL_MS && cachedStatus !== 'unknown') {
    return cachedStatus
  }

  try {
    await db.execute('SELECT 1')
    cachedStatus = 'healthy'
  } catch {
    cachedStatus = 'unhealthy'
  }

  lastCheck = Date.now()
  return cachedStatus
}

// Rotas que permanecem acessíveis mesmo durante processamento ou DB offline.
// O matching é por segmento (`isPublicRoute`): /health-admin ou /docs-interno
// NÃO são liberados por começarem com o texto de uma rota pública.
const ROTAS_PUBLICAS = ['/api/auth', '/docs', '/health']

// Rotas que respondem sem consultar o banco: a checagem de saúde não se aplica.
// /health faz a própria verificação e /docs é estático. /api/auth NÃO entra
// aqui de propósito — login e sessão vivem no banco; sem ele o Better Auth
// devolve INTERNAL_SERVER_ERROR com a stack inteira do driver. Melhor 503.
const ROTAS_SEM_BANCO = ['/docs', '/health']

export function createDbGuard() {
  return (app: Elysia) =>
    app.onBeforeHandle(async ({ request }) => {
      const pathname = new URL(request.url).pathname

      // Sempre permite /health e /docs — não dependem do banco
      if (isPublicRoute(pathname, ROTAS_SEM_BANCO)) {
        return undefined
      }

      // Bloqueia requisições enquanto o servidor estiver processando dados.
      // /api/auth segue liberado: quem está importando pode precisar logar.
      if (isProcessing() && !isPublicRoute(pathname, ROTAS_PUBLICAS)) {
        throw new AppError(
          ErrorCode.IMPORTACAO_CONCORRENTE,
          'Servidor em processamento de dados. Tente novamente em instantes.',
          HttpStatusCode.SERVICE_UNAVAILABLE,
          null,
        )
      }

      const status = await checkDb()

      if (status === 'unhealthy') {
        throw new AppError(
          ErrorCode.DATABASE_UNAVAILABLE,
          'Banco de dados indisponível. Tente novamente em instantes.',
          HttpStatusCode.SERVICE_UNAVAILABLE,
          null,
        )
      }

      return undefined
    })
}
