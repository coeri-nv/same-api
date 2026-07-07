import type { Elysia } from 'elysia'

import { db } from '@/database/client'
import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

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

const ROTAS_PUBLICAS = ['/health', '/docs']

export function createDbGuard() {
  return (app: Elysia) =>
    app.onBeforeHandle(async ({ request }) => {
      const pathname = new URL(request.url).pathname

      if (ROTAS_PUBLICAS.some((rota) => pathname.startsWith(rota))) {
        return undefined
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
