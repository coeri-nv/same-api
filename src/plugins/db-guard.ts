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

export function createDbGuard() {
  return (app: Elysia) =>
    app.onBeforeHandle(async ({ request }) => {
      const pathname = new URL(request.url).pathname

      // Sempre permite /health e /docs
      if (isPublicRoute(pathname, ROTAS_PUBLICAS)) {
        return undefined
      }

      // Bloqueia requisições enquanto o servidor estiver processando dados
      if (isProcessing()) {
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
