import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { Elysia, t } from 'elysia'

import { AppError } from '@/errors/AppError'
import { ErrorCode } from '@/errors/error-codes'
import { HttpStatusCode } from '@/errors/http-status-codes'

import { setupErrorHandler } from '../error-handler'

const originalConsoleError = console.error

beforeAll(() => {
  console.error = () => {}
})

afterAll(() => {
  console.error = originalConsoleError
})

function createApp() {
  return new Elysia()
    .use(setupErrorHandler)
    .get('/success', () => ({ data: 'ok', success: true }))
    .get('/app-error', () => {
      throw new AppError(
        ErrorCode.ESTUDANTE_NOT_FOUND,
        'Estudante não encontrado',
        HttpStatusCode.NOT_FOUND,
        null,
      )
    })
    .get('/app-error-with-details', () => {
      throw new AppError(
        ErrorCode.VALIDATION_ERROR,
        'Dados inválidos',
        HttpStatusCode.BAD_REQUEST,
        [{ field: 'email', message: 'Email inválido' }],
      )
    })
    .get('/internal-error', () => {
      throw new Error('Erro inesperado no servidor')
    })
    .get('/thrown-string', () => {
      throw 'string error'
    })
    .post('/validate', ({ body }) => body, {
      body: t.Object({
        email: t.String({ format: 'email' }),
        nome: t.String({ minLength: 1 }),
      }),
    })
}

async function handle(
  path: string,
  init?: RequestInit,
): Promise<{ body: Record<string, unknown>; status: number }> {
  const app = createApp()
  const url = path.startsWith('http') ? path : `http://localhost${path}`
  const response = await app.handle(new Request(url, init))
  const body = await response.json()
  return { body, status: response.status }
}

describe('setupErrorHandler - NOT_FOUND', () => {
  it('deve retornar 404 para rota inexistente', async () => {
    const { body, status } = await handle('/rota-inexistente')

    expect(status).toBe(404)
    expect(body).toEqual({
      error: {
        code: 'NOT_FOUND',
        details: null,
        message: 'Rota não encontrada',
        statusCode: 404,
      },
      success: false,
    })
  })
})

describe('setupErrorHandler - AppError', () => {
  it('deve retornar status e code do AppError', async () => {
    const { body, status } = await handle('/app-error')

    expect(status).toBe(404)
    expect(body).toEqual({
      error: {
        code: 'ESTUDANTE_NOT_FOUND',
        details: null,
        message: 'Estudante não encontrado',
        statusCode: 404,
      },
      success: false,
    })
  })

  it('deve incluir details quando presentes', async () => {
    const { body, status } = await handle('/app-error-with-details')

    expect(status).toBe(400)
    expect(body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        details: [{ field: 'email', message: 'Email inválido' }],
        message: 'Dados inválidos',
        statusCode: 400,
      },
      success: false,
    })
  })
})

describe('setupErrorHandler - VALIDATION (TypeBox)', () => {
  it('deve retornar 400 com detalhes para body inválido', async () => {
    const { body, status } = await handle('/validate', {
      body: JSON.stringify({ email: 'invalido', nome: '' }),
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    })

    expect(status).toBe(400)
    expect(body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        statusCode: 400,
      },
      success: false,
    })

    const details = (body as { error: { details: Array<Record<string, unknown>> } }).error.details
    expect(details.length).toBeGreaterThan(0)
    expect(details.some((d) => String(d.field).includes('nome'))).toBe(true)
    expect(details.some((d) => String(d.field).includes('email'))).toBe(true)
  })

  it('deve usar fallback "Erro de validação desconhecido" quando extractValidationErrors retorna vazio (lines 65-69)', async () => {
    const app = new Elysia()
      .use((app) => setupErrorHandler(app, () => []))
      .post('/validate', ({ body }) => body, {
        body: t.Object({ nome: t.String({ minLength: 1 }) }),
      })

    const response = await app.handle(
      new Request('http://localhost/validate', {
        body: JSON.stringify({ nome: '' }),
        headers: { 'content-type': 'application/json' },
        method: 'POST',
      }),
    )

    const body = await response.json()

    expect(response.status).toBe(400)
    expect(body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        details: [
          {
            field: 'root',
            message: 'Erro de validação desconhecido',
          },
        ],
        message: 'Dados inválidos',
        statusCode: 400,
      },
      success: false,
    })
  })
})

describe('setupErrorHandler - PARSE', () => {
  it('deve retornar 400 para JSON com trailing comma (else branch)', async () => {
    const { body, status } = await handle('/validate', {
      body: '{"nome": "Joao", "email": "joao@test.com",}',
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    })

    expect(status).toBe(400)
    expect(body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Erro ao processar requisição',
        statusCode: 400,
      },
      success: false,
    })

    const details = (body as { error: { details: Array<Record<string, unknown>> } }).error.details
    expect(details[0].field).toBe('body')
    expect(String(details[0].message)).toContain('JSON mal formatado')
  })

  it('deve tratar JSON com } como erro Unexpected (linha 29)', async () => {
    const { body, status } = await handle('/validate', {
      body: '}',
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    })

    expect(status).toBe(400)
    expect(body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Erro ao processar requisição',
        statusCode: 400,
      },
      success: false,
    })

    const details = (body as { error: { details: Array<Record<string, unknown>> } }).error.details
    expect(details[0].field).toBe('body')
    expect(String(details[0].message)).toContain('JSON mal formatado')
  })

  it('deve tratar string JSON não fechada como erro genérico (else branch)', async () => {
    const { body, status } = await handle('/validate', {
      body: '"unclosed string',
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    })

    expect(status).toBe(400)
    expect(body).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Erro ao processar requisição',
        statusCode: 400,
      },
      success: false,
    })

    const details = (body as { error: { details: Array<Record<string, unknown>> } }).error.details
    expect(details[0].field).toBe('body')
    expect(String(details[0].message)).toContain('JSON mal formatado')
  })
})

describe('setupErrorHandler - INTERNAL_ERROR', () => {
  it('deve retornar 500 para Error comum', async () => {
    const { body, status } = await handle('/internal-error')

    expect(status).toBe(500)
    expect(body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        details: null,
        message: 'Erro interno do servidor',
        statusCode: 500,
      },
      success: false,
    })
  })

  it('deve retornar 500 para string lançada', async () => {
    const { body, status } = await handle('/thrown-string')

    expect(status).toBe(500)
    expect(body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        details: null,
        message: 'Erro interno do servidor',
        statusCode: 500,
      },
      success: false,
    })
  })
})

describe('setupErrorHandler - rota normal', () => {
  it('não deve interferir em respostas de sucesso', async () => {
    const { body, status } = await handle('/success')

    expect(status).toBe(200)
    expect(body).toEqual({ data: 'ok', success: true })
  })
})
