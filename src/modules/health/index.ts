import { Elysia, t } from 'elysia'

import { ROUTES } from '@/constants/routes'
import { db } from '@/database/client'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { getProcessingInfo } from './processing'

const startTime = Date.now()

export const healthRoutes = new Elysia({ prefix: ROUTES.health }).get(
  '',
  async ({ set }) => {
    const uptime = Math.floor((Date.now() - startTime) / 1000)
    const timestamp = new Date().toISOString()

    // Verifica processamento de dados primeiro (tem precedência sobre DB)
    const processing = getProcessingInfo()
    if (processing.isProcessing) {
      set.status = HttpStatusCode.SERVICE_UNAVAILABLE

      return {
        message: `🔄 Servidor em processamento: ${processing.description}`,
        status: 'processing',
        timestamp,
        uptime: {
          formatted: formatUptime(uptime),
          seconds: uptime,
        },
      }
    }

    let dbOk = true
    try {
      await db.execute('SELECT 1')
    } catch {
      dbOk = false
    }

    if (!dbOk) {
      set.status = HttpStatusCode.SERVICE_UNAVAILABLE
    }

    return {
      message: dbOk
        ? '🏥 API está saudável e pronta para ser acionada!'
        : '❌ Banco de dados indisponível',
      status: dbOk ? 'ok' : 'error',
      timestamp,
      uptime: {
        formatted: formatUptime(uptime),
        seconds: uptime,
      },
    }
  },
  {
    detail: {
      description:
        'Verifica a saúde da API, conexão com banco de dados, processamento de dados, uptime e timestamp.',
      summary: 'Verificar saúde da API',
    },
    response: t.Object({
      message: t.String({
        description: 'Mensagem de status da API',
        examples: [
          '🏥 API está saudável e pronta para ser acionada!',
          '❌ Banco de dados indisponível',
          '🔄 Servidor em processamento: seed de dados',
        ],
      }),
      status: t.String({
        description: 'Status da API (ok | error | processing)',
        examples: ['ok'],
      }),
      timestamp: t.String({
        description: 'Timestamp da resposta (ISO 8601 format)',
        examples: ['2026-04-11T10:30:00.000Z'],
        format: 'date-time',
      }),
      uptime: t.Object({
        formatted: t.String({
          description: 'Uptime formatado (e.g., "1d 2h 30m 45s")',
          examples: ['1d 2h 30m 45s'],
        }),
        seconds: t.Number({
          description: 'Uptime em segundos',
          examples: [93784],
        }),
      }),
    }),
  },
)

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  const parts = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`)

  return parts.join(' ')
}
