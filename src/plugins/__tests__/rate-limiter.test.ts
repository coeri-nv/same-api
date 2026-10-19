import { describe, expect, it } from 'bun:test'
import { Elysia } from 'elysia'

import { setupErrorHandler } from '../error-handler'
import { createRateLimiter, type RateLimiterRules } from '../rate-limiter'

/** Tipo estrutural mínimo — os testes só usam app.handle() de instâncias Elysia. */
interface ElysiaLike {
  handle: (request: Request) => Promise<Response>
}

function createApp(rules: RateLimiterRules) {
  return new Elysia()
    .use(setupErrorHandler)
    .use(createRateLimiter(rules))
    .get('/api/data', () => ({ data: 'test' }))
    .get('/api/public', () => ({ public: true }))
    .post('/api/data', () => ({ created: true }))
    .post('/api/login', () => ({ token: 'abc' }))
    .get('/admin', () => ({ admin: true }))
}

async function handle(
  app: ElysiaLike,
  path: string,
  init?: RequestInit,
): Promise<{ body: Record<string, unknown>; status: number }> {
  const url = path.startsWith('http') ? path : `http://localhost${path}`
  const response = await app.handle(new Request(url, init))
  const json = response.headers.get('content-type')?.includes('application/json')
  const body = json ? await response.json() : {}
  return { body, status: response.status }
}

describe('createRateLimiter - sem regra correspondente', () => {
  const rules: RateLimiterRules = {}

  it('deve permitir requisição quando não há regra para a rota', async () => {
    const app = createApp(rules)
    const { body, status } = await handle(app, '/api/data')

    expect(status).toBe(200)
    expect(body).toEqual({ data: 'test' })
  })

  it('deve permitir requisição com regra vazia para o método', async () => {
    const app = createApp({ GET: {} })
    const { body, status } = await handle(app, '/api/data')

    expect(status).toBe(200)
    expect(body).toEqual({ data: 'test' })
  })
})

describe('createRateLimiter - regra default (*) global', () => {
  const rules: RateLimiterRules = {
    '*': { max: 2, window: 60_000 },
  }

  it('deve passar quando abaixo do limite', async () => {
    const app = createApp(rules)
    const res1 = await handle(app, '/api/data')
    expect(res1.status).toBe(200)

    const res2 = await handle(app, '/api/public')
    expect(res2.status).toBe(200)
  })

  it('deve bloquear com 429 quando excede o limite global', async () => {
    const app = createApp(rules)

    const res1 = await handle(app, '/api/data')
    expect(res1.status).toBe(200)

    const res2 = await handle(app, '/api/data')
    expect(res2.status).toBe(200)

    const res3 = await handle(app, '/api/data')
    expect(res3.status).toBe(429)
    expect(res3.body).toMatchObject({
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        statusCode: 429,
      },
      success: false,
    })
  })

  it('deve incluir retryAfter e window nos detalhes do erro', async () => {
    const app = createApp({ '*': { max: 1, window: 10_000 } })

    await handle(app, '/api/data')

    const { body } = await handle(app, '/api/data')
    const details = (body as { error: { details: { retryAfter: number; window: number } } }).error
      .details

    expect(details.retryAfter).toBeGreaterThan(0)
    expect(details.retryAfter).toBeLessThanOrEqual(10)
    expect(details.window).toBe(10_000)
  })
})

describe('createRateLimiter - path específico (exact match)', () => {
  const rules: RateLimiterRules = {
    POST: {
      '/api/login': { max: 1, window: 60_000 },
    },
  }

  it('deve limitar /api/login a 1 requisição POST', async () => {
    const app = createApp(rules)

    const res1 = await handle(app, '/api/login', { method: 'POST' })
    expect(res1.status).toBe(200)

    const res2 = await handle(app, '/api/login', { method: 'POST' })
    expect(res2.status).toBe(429)
  })

  it('não deve afetar outras rotas POST', async () => {
    const app = createApp(rules)

    const res1 = await handle(app, '/api/data', { method: 'POST' })
    expect(res1.status).toBe(200)

    const res2 = await handle(app, '/api/data', { method: 'POST' })
    expect(res2.status).toBe(200)
  })

  it('não deve afetar GET para a mesma rota', async () => {
    const app = createApp(rules)

    await handle(app, '/api/login', { method: 'POST' })

    const res = await handle(app, '/api/data')
    expect(res.status).toBe(200)
  })
})

describe('createRateLimiter - path com wildcard (*)', () => {
  const rules: RateLimiterRules = {
    GET: {
      '/api/*': { max: 2, window: 60_000 },
    },
  }

  it('deve limitar /api/data após 3 requisições (wildcard)', async () => {
    const app = createApp(rules)

    await handle(app, '/api/data')
    await handle(app, '/api/data')

    const res3 = await handle(app, '/api/data')
    expect(res3.status).toBe(429)
  })

  it('não deve limitar rotas fora do wildcard', async () => {
    const app = createApp(rules)

    await handle(app, '/api/data')
    await handle(app, '/api/data')

    const res = await handle(app, '/admin')
    expect(res.status).toBe(200)
  })
})

describe('createRateLimiter - regras de convites (exata + curinga)', () => {
  const rules: RateLimiterRules = {
    POST: {
      '/convites/*': { max: 2, window: 60_000 },
    },
  }

  function createConvitesApp() {
    return new Elysia()
      .use(setupErrorHandler)
      .use(createRateLimiter(rules))
      .post('/convites', () => ({ created: true }))
      .post('/convites/aceitar', () => ({ aceito: true }))
      .post('/convites/:id/reenviar', () => ({ reenviado: true }))
  }

  it('deve aplicar a regra exata de /convites/aceitar', async () => {
    const app = createConvitesApp()

    await handle(app, '/convites/aceitar', { method: 'POST' })
    await handle(app, '/convites/aceitar', { method: 'POST' })

    const res3 = await handle(app, '/convites/aceitar', { method: 'POST' })
    expect(res3.status).toBe(429)
  })

  it('deve aplicar a regra curinga a /convites/:id/reenviar', async () => {
    const app = createConvitesApp()
    const caminho = '/convites/019d8373-96d0-7482-9838-a51b00466400/reenviar'

    await handle(app, caminho, { method: 'POST' })
    await handle(app, caminho, { method: 'POST' })

    const res3 = await handle(app, caminho, { method: 'POST' })
    expect(res3.status).toBe(429)
  })

  it('não deve limitar POST /convites (criação) — fora do curinga', async () => {
    const app = createConvitesApp()

    for (let i = 0; i < 5; i++) {
      const res = await handle(app, '/convites', { method: 'POST' })
      expect(res.status).toBe(200)
    }
  })
})

/** Simula a conexão vinda de um socket com o IP informado (como o Bun faz em
 * requisições reais via request.server.requestIP). */
function requestComSocket(
  url: string,
  address: string,
  headers: Record<string, string> = {},
): Request {
  const request = new Request(url, { headers })
  Object.defineProperty(request, 'server', {
    value: { requestIP: () => ({ address, family: 'IPv4', port: 0 }) },
  })
  return request
}

describe('createRateLimiter - identificação do IP (resistente a spoofing)', () => {
  const rules: RateLimiterRules = {
    '*': { max: 1, window: 60_000 },
  }

  it('deve ignorar x-forwarded-for de clientes diretos (mesmo bucket)', async () => {
    const app = createApp(rules)

    const res1 = await handle(app, '/api/data', {
      headers: { 'x-forwarded-for': '192.168.1.1' },
    })
    expect(res1.status).toBe(200)

    // Header rotativo NÃO cria bucket novo: cliente direto não é proxy confiável
    const res2 = await handle(app, '/api/data', {
      headers: { 'x-forwarded-for': '192.168.1.2' },
    })
    expect(res2.status).toBe(429)
  })

  it('deve usar o IP do socket quando disponível (independente do header)', async () => {
    const app = createApp(rules)

    const res1 = await app.handle(requestComSocket('http://localhost/api/data', '203.0.113.1'))
    expect(res1.status).toBe(200)

    const res2 = await app.handle(requestComSocket('http://localhost/api/data', '203.0.113.2'))
    expect(res2.status).toBe(200)
  })

  it('deve bloquear o mesmo IP de socket ao exceder o limite', async () => {
    const app = createApp(rules)

    await app.handle(requestComSocket('http://localhost/api/data', '10.0.0.5'))

    const res = await app.handle(requestComSocket('http://localhost/api/data', '10.0.0.5'))
    expect(res.status).toBe(429)
  })

  it('deve confiar no x-forwarded-for apenas vindo de proxy de confiança (loopback)', async () => {
    const app = createApp(rules)

    const res1 = await app.handle(
      requestComSocket('http://localhost/api/data', '127.0.0.1', {
        'x-forwarded-for': '203.0.113.9',
      }),
    )
    expect(res1.status).toBe(200)

    const res2 = await app.handle(
      requestComSocket('http://localhost/api/data', '127.0.0.1', {
        'x-forwarded-for': '203.0.113.10',
      }),
    )
    expect(res2.status).toBe(200)
  })

  it('deve ignorar x-forwarded-for inválido mesmo vindo de proxy de confiança', async () => {
    const app = createApp(rules)

    const res1 = await app.handle(
      requestComSocket('http://localhost/api/data', '127.0.0.1', {
        'x-forwarded-for': 'nao-e-um-ip',
      }),
    )
    expect(res1.status).toBe(200)

    // Sem IP válido no header, cai no IP do socket → mesmo bucket → 429
    const res2 = await app.handle(
      requestComSocket('http://localhost/api/data', '127.0.0.1', {
        'x-forwarded-for': 'tambem-invalido',
      }),
    )
    expect(res2.status).toBe(429)
  })
})

describe('createRateLimiter - janela de tempo expira', () => {
  it('deve resetar o contador após o fim da janela', async () => {
    const app = createApp({ '*': { max: 1, window: 100 } })

    await handle(app, '/api/data')

    const res2 = await handle(app, '/api/data')
    expect(res2.status).toBe(429)

    await new Promise((resolve) => setTimeout(resolve, 150))

    const res3 = await handle(app, '/api/data')
    expect(res3.status).toBe(200)
  })
})

describe('createRateLimiter - método diferente, regra diferente', () => {
  const rules: RateLimiterRules = {
    GET: {
      '/api/data': { max: 5, window: 60_000 },
    },
    POST: {
      '/api/data': { max: 1, window: 60_000 },
    },
  }

  it('deve aplicar regras diferentes para GET e POST na mesma rota', async () => {
    const app = createApp(rules)

    const get1 = await handle(app, '/api/data')
    expect(get1.status).toBe(200)

    const post1 = await handle(app, '/api/data', { method: 'POST' })
    expect(post1.status).toBe(200)

    const post2 = await handle(app, '/api/data', { method: 'POST' })
    expect(post2.status).toBe(429)

    const get2 = await handle(app, '/api/data')
    expect(get2.status).toBe(200)
  })
})

describe('createRateLimiter - cleanup de entradas expiradas', () => {
  it('deve remover entradas expiradas do store via cleanup interval', async () => {
    const capturedCallbacks: Array<() => void> = []
    const originalSetInterval = globalThis.setInterval

    globalThis.setInterval = ((fn: () => void, _ms: number): unknown => {
      capturedCallbacks.push(fn)
      return 1
    }) as typeof globalThis.setInterval

    try {
      const app = createApp({ '*': { max: 5, window: 50 } })

      await handle(app, '/api/data', {
        headers: { 'x-forwarded-for': '10.0.0.1' },
      })
      await handle(app, '/api/data', {
        headers: { 'x-forwarded-for': '10.0.0.2' },
      })

      await new Promise((resolve) => setTimeout(resolve, 70))

      for (const cb of capturedCallbacks) {
        cb()
      }

      const res1 = await handle(app, '/api/data', {
        headers: { 'x-forwarded-for': '10.0.0.1' },
      })
      expect(res1.status).toBe(200)

      const res2 = await handle(app, '/api/data', {
        headers: { 'x-forwarded-for': '10.0.0.2' },
      })
      expect(res2.status).toBe(200)
    } finally {
      globalThis.setInterval = originalSetInterval
    }
  })
})
