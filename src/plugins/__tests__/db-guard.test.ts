import { afterEach, describe, expect, it, mock } from 'bun:test'
import { Elysia } from 'elysia'

const mockExecute = mock<(query: string) => Promise<unknown>>()
mockExecute.mockRejectedValue(new Error('DB connection failed'))

mock.module('@/database/client', () => ({
  db: {
    execute: mockExecute,
  },
}))

import { finishProcessing, tryStartProcessing } from '@/modules/health/processing'

import { createDbGuard } from '../db-guard'
import { setupErrorHandler } from '../error-handler'

function createApp() {
  return new Elysia()
    .use(setupErrorHandler)
    .use(createDbGuard())
    .get('/health', () => ({ status: 'healthy' }))
    .get('/health/live', () => ({ live: true }))
    .get('/health-admin', () => ({ admin: true }))
    .get('/docs', () => ({ docs: true }))
    .get('/docs/swagger', () => ({ swagger: true }))
    .get('/docs-interno', () => ({ interno: true }))
    .get('/success', () => ({ data: 'ok', success: true }))
    .get('/api/data', () => ({ data: 'test' }))
    .get('/api/auth/get-session', () => ({ session: null }))
}

afterEach(() => {
  finishProcessing()
})

async function handle(path: string): Promise<{ body: Record<string, unknown>; status: number }> {
  const app = createApp()
  const url = path.startsWith('http') ? path : `http://localhost${path}`
  const response = await app.handle(new Request(url))
  const body = await response.json()
  return { body, status: response.status }
}

describe('createDbGuard - rotas públicas bypassam a verificação', () => {
  it('deve permitir /health com 200 mesmo com DB indisponível', async () => {
    const { body, status } = await handle('/health')

    expect(status).toBe(200)
    expect(body).toEqual({ status: 'healthy' })
  })

  it('deve permitir /docs com 200 mesmo com DB indisponível', async () => {
    const { body, status } = await handle('/docs')

    expect(status).toBe(200)
    expect(body).toEqual({ docs: true })
  })

  it('deve permitir /docs/swagger com 200 mesmo com DB indisponível', async () => {
    const { body, status } = await handle('/docs/swagger')

    expect(status).toBe(200)
    expect(body).toEqual({ swagger: true })
  })

  it('deve permitir sub-rota /health/live com 200 mesmo com DB indisponível', async () => {
    const { body, status } = await handle('/health/live')

    expect(status).toBe(200)
    expect(body).toEqual({ live: true })
  })
})

describe('createDbGuard - matching de rota pública por segmento', () => {
  it.each(['/health-admin', '/docs-interno'])('não deve tratar %s como pública', async (path) => {
    const { body, status } = await handle(path)

    expect(status).toBe(503)
    expect(body).toMatchObject({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        statusCode: 503,
      },
      success: false,
    })
  })
})

describe('createDbGuard - DB indisponível bloqueia rotas não públicas', () => {
  it('deve retornar 503 com estrutura de erro correta', async () => {
    const { body, status } = await handle('/api/data')

    expect(status).toBe(503)
    expect(body).toEqual({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        details: null,
        message: 'Banco de dados indisponível. Tente novamente em instantes.',
        statusCode: 503,
      },
      success: false,
    })
  })

  it('deve retornar 503 também para /success', async () => {
    const { body, status } = await handle('/success')

    expect(status).toBe(503)
    expect(body).toMatchObject({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        statusCode: 503,
      },
      success: false,
    })
  })

  it('deve retornar 503 também para /api/auth/* (login e sessão dependem do banco)', async () => {
    const { body, status } = await handle('/api/auth/get-session')

    expect(status).toBe(503)
    expect(body).toMatchObject({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        statusCode: 503,
      },
      success: false,
    })
  })

  it('deve continuar bloqueando mesmo com mock que eventualmente resolve (cache)', async () => {
    mockExecute.mockResolvedValue(undefined)

    const { body, status } = await handle('/api/data')

    expect(status).toBe(503)
    expect(body).toMatchObject({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        statusCode: 503,
      },
      success: false,
    })
  })
})

describe('createDbGuard - rotas públicas após cache unhealthy', () => {
  it('deve continuar permitindo /health mesmo após cache de unhealthy', async () => {
    const { body, status } = await handle('/health')

    expect(status).toBe(200)
    expect(body).toEqual({ status: 'healthy' })
  })
})

describe('createDbGuard - servidor em processamento', () => {
  it('deve retornar 503 IMPORTACAO_CONCORRENTE para rotas não públicas', async () => {
    tryStartProcessing('importação de matrículas')

    const { body, status } = await handle('/api/data')

    expect(status).toBe(503)
    expect(body).toEqual({
      error: {
        code: 'IMPORTACAO_CONCORRENTE',
        details: null,
        message: 'Servidor em processamento de dados. Tente novamente em instantes.',
        statusCode: 503,
      },
      success: false,
    })
  })

  it('deve bloquear também /success durante processamento', async () => {
    tryStartProcessing('importação de frequências')

    const { body, status } = await handle('/success')

    expect(status).toBe(503)
    expect(body).toMatchObject({
      error: {
        code: 'IMPORTACAO_CONCORRENTE',
        statusCode: 503,
      },
      success: false,
    })
  })

  it('deve continuar permitindo /health durante processamento', async () => {
    tryStartProcessing('importação de matrículas')

    const { body, status } = await handle('/health')

    expect(status).toBe(200)
    expect(body).toEqual({ status: 'healthy' })
  })

  it('deve continuar permitindo /docs durante processamento', async () => {
    tryStartProcessing('importação de matrículas')

    const { body, status } = await handle('/docs')

    expect(status).toBe(200)
    expect(body).toEqual({ docs: true })
  })

  it('deve liberar as rotas após finishProcessing', async () => {
    tryStartProcessing('importação de matrículas')
    finishProcessing()

    // Com o lock liberado, o bloqueio de processamento deixa de se aplicar.
    // (O DB pode estar com cache unhealthy dos testes anteriores — o que
    // importa aqui é que o erro NÃO é mais IMPORTACAO_CONCORRENTE.)
    const { body } = await handle('/api/data')

    expect(body).not.toEqual(
      expect.objectContaining({
        error: expect.objectContaining({ code: 'IMPORTACAO_CONCORRENTE' }),
      }),
    )
  })
})
