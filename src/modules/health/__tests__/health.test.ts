import { afterEach, describe, expect, it, mock } from 'bun:test'
import { Elysia } from 'elysia'

const mockExecute = mock<(query: string) => Promise<unknown>>()
mockExecute.mockResolvedValue(undefined)

mock.module('@/database/client', () => ({
  db: {
    execute: mockExecute,
  },
}))

import { healthRoutes } from '../index'
import { finishProcessing, tryStartProcessing } from '../processing'

async function handleHealth(): Promise<{
  body: Record<string, unknown>
  status: number
}> {
  const app = new Elysia().use(healthRoutes)
  const response = await app.handle(new Request('http://localhost/health'))
  const body = await response.json()
  return { body, status: response.status }
}

afterEach(() => {
  finishProcessing()
})

describe('GET /health - banco disponível', () => {
  it('deve retornar 200 com status ok', async () => {
    mockExecute.mockResolvedValue(undefined)

    const { body, status } = await handleHealth()

    expect(status).toBe(200)
    expect(body.status).toBe('ok')
    expect(body.message).toContain('saudável')
    expect(body.timestamp).toEqual(expect.any(String))
    expect(body.uptime).toMatchObject({
      formatted: expect.any(String),
      seconds: expect.any(Number),
    })
  })
})

describe('GET /health - banco indisponível', () => {
  it('deve retornar 503 com status error', async () => {
    mockExecute.mockRejectedValue(new Error('connection refused'))

    const { body, status } = await handleHealth()

    expect(status).toBe(503)
    expect(body.status).toBe('error')
    expect(body.message).toContain('indisponível')
  })
})

describe('GET /health - servidor em processamento', () => {
  it('deve retornar 503 com status processing e precedência sobre o banco', async () => {
    // Mesmo com o banco disponível, o processamento tem precedência
    mockExecute.mockResolvedValue(undefined)
    tryStartProcessing('importação de matrículas: matriculas.xlsx')

    const { body, status } = await handleHealth()

    expect(status).toBe(503)
    expect(body.status).toBe('processing')
    expect(body.message).toContain('importação de matrículas: matriculas.xlsx')
  })
})
