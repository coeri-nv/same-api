import { afterEach, describe, expect, it, mock } from 'bun:test'
import { Elysia } from 'elysia'

const mockHandler = mock<(request: Request) => Promise<Response>>()

// O mock precisa estar registrado ANTES do módulo do plugin ser carregado —
// o plugin captura `auth.handler` no load (`mount(auth.handler)`). Como os
// imports estáticos são hoisted, o plugin é importado dinamicamente aqui,
// DEPOIS do mock.module. Isso também protege contra vazamento de mock de
// outros arquivos de teste no mesmo processo (ex.: auth-guard.test.ts, que
// mocka '@/auth' sem handler).
mock.module('@/auth', () => ({
  auth: {
    api: {
      getSession: mock(() => null),
    },
    handler: (request: Request) => {
      mockHandler(request)
      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'content-type': 'application/json' },
        status: 200,
      })
    },
  },
}))

const { authPlugin } = await import('../auth')
const { setupErrorHandler } = await import('../error-handler')

function createApp() {
  return new Elysia().use(setupErrorHandler).use(authPlugin)
}

async function handle(
  path: string,
  method = 'GET',
): Promise<{ body: Record<string, unknown>; status: number }> {
  const response = await createApp().handle(new Request(`http://localhost${path}`, { method }))
  const json = response.headers.get('content-type')?.includes('application/json')
  const body = json ? await response.json() : {}
  return { body, status: response.status }
}

afterEach(() => {
  mockHandler.mockReset()
})

describe('authPlugin - endpoints nativos do Better Auth bloqueados', () => {
  it.each(['/api/auth/change-password', '/api/auth/update-user'])(
    'deve responder 404 para %s sem chamar o handler',
    async (path) => {
      const { body, status } = await handle(path, 'POST')

      expect(status).toBe(404)
      expect(body).toMatchObject({ error: { code: 'NOT_FOUND' }, success: false })
      expect(mockHandler).not.toHaveBeenCalled()
    },
  )

  it('deve repassar POST /api/auth/sign-in/email ao handler', async () => {
    const { body, status } = await handle('/api/auth/sign-in/email', 'POST')

    expect(status).toBe(200)
    expect(body).toEqual({ ok: true })
    expect(mockHandler).toHaveBeenCalledTimes(1)
  })

  it('deve repassar GET /api/auth/get-session ao handler', async () => {
    const { status } = await handle('/api/auth/get-session')

    expect(status).toBe(200)
    expect(mockHandler).toHaveBeenCalledTimes(1)
  })
})

describe('authPlugin - rotas fora de /api/auth', () => {
  // Regressão do mount sem caminho: o wildcard `ALL /*` capturava rota
  // inexistente e repassava ao Better Auth, que respondia 404 SEM corpo —
  // e o Chrome exibia a página de erro genérica dele.
  it('deve responder 404 com o envelope JSON sem chamar o handler', async () => {
    const { body, status } = await handle('/estudante')

    expect(status).toBe(404)
    expect(body).toMatchObject({
      error: { code: 'NOT_FOUND', details: null, message: 'Rota não encontrada', statusCode: 404 },
      success: false,
    })
    expect(mockHandler).not.toHaveBeenCalled()
  })

  it('deve repassar ao handler o caminho COMPLETO, com o prefixo /api/auth', async () => {
    const caminhos: string[] = []

    mockHandler.mockImplementationOnce((request: Request) => {
      caminhos.push(new URL(request.url).pathname)
      return new Promise((resolve) => {
        resolve(
          new Response(JSON.stringify({ ok: true }), {
            headers: { 'content-type': 'application/json' },
            status: 200,
          }),
        )
      })
    })

    const { status } = await handle('/api/auth/get-session')

    expect(status).toBe(200)
    expect(caminhos).toEqual(['/api/auth/get-session'])
  })
})
