import { describe, expect, it } from 'bun:test'
import { Elysia } from 'elysia'

import { setupCors } from '../cors'

const ORIGENS_PERMITIDAS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
]

function createApp(origensPermitidas?: readonly string[]) {
  const app = new Elysia()
  if (origensPermitidas) {
    return app
      .use((instance) => setupCors(instance, { origensPermitidas }))
      .get('/teste', () => ({ ok: true }))
  }
  return app.use(setupCors).get('/teste', () => ({ ok: true }))
}

async function handleRequest(
  origin: null | string,
  method = 'GET',
  origensPermitidas?: readonly string[],
): Promise<{ headers: Headers; status: number }> {
  const app = createApp(origensPermitidas)
  const headers: Record<string, string> = {}
  if (origin !== null) {
    headers.origin = origin
  }

  const response = await app.handle(new Request('http://localhost/teste', { headers, method }))
  return { headers: response.headers, status: response.status }
}

describe('setupCors - origens permitidas', () => {
  it.each(ORIGENS_PERMITIDAS)('deve refletir a origem permitida %s', async (origin) => {
    const { headers } = await handleRequest(origin)

    expect(headers.get('Access-Control-Allow-Origin')).toBe(origin)
    expect(headers.get('Vary')).toBe('Origin')
  })

  it('não deve enviar Access-Control-Allow-Origin quando não há header Origin', async () => {
    const { headers } = await handleRequest(null)

    expect(headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})

describe('setupCors - origens não permitidas', () => {
  // O plugin cai em env.BETTER_AUTH_TRUSTED_ORIGINS quando nenhuma lista é
  // passada. Sem a lista explícita abaixo, o teste dependeria do .env de quem
  // roda a suíte: uma origem extra (ex.: http://localhost:8080 para acesso
  // pela rede) faria a asserção negativa falhar sem que o CORS esteja errado.
  it.each(['https://evil.com', 'http://localhost:8080', ''])(
    'não deve refletir a origem não permitida %s',
    async (origin) => {
      const { headers } = await handleRequest(origin, 'GET', ORIGENS_PERMITIDAS)

      expect(headers.get('Access-Control-Allow-Origin')).toBeNull()
    },
  )
})

describe('setupCors - preflight OPTIONS', () => {
  it('deve responder 204 com headers CORS', async () => {
    const { headers, status } = await handleRequest('http://localhost:3000', 'OPTIONS')

    expect(status).toBe(204)
    expect(headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:3000')
    expect(headers.get('Access-Control-Allow-Methods')).toContain('GET')
    expect(headers.get('Access-Control-Allow-Headers')).toContain('Content-Type')
    expect(headers.get('Access-Control-Max-Age')).toBe('86400')
  })

  it('deve responder 204 mesmo sem origem permitida', async () => {
    const { status } = await handleRequest('https://evil.com', 'OPTIONS')

    expect(status).toBe(204)
  })
})

describe('setupCors - headers em requisições normais', () => {
  it('deve incluir métodos e headers permitidos em qualquer resposta', async () => {
    const { headers } = await handleRequest(null)

    expect(headers.get('Access-Control-Allow-Methods')).toBe(
      'GET, POST, PUT, DELETE, PATCH, OPTIONS',
    )
    expect(headers.get('Access-Control-Allow-Headers')).toBe(
      'Content-Type, Authorization, X-Requested-With',
    )
  })

  it('deve enviar Vary: Origin mesmo para origem não permitida', async () => {
    const { headers } = await handleRequest('https://evil.com', 'GET', ORIGENS_PERMITIDAS)

    expect(headers.get('Vary')).toBe('Origin')
    expect(headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})

describe('setupCors - origens configuráveis (BETTER_AUTH_TRUSTED_ORIGINS)', () => {
  it('deve refletir origem de produção passada na configuração', async () => {
    const app = createApp(['https://app.same.producao.com'])
    const response = await app.handle(
      new Request('http://localhost/teste', {
        headers: { origin: 'https://app.same.producao.com' },
      }),
    )

    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://app.same.producao.com',
    )
  })

  it('não deve refletir origem fora da lista configurada', async () => {
    const app = createApp(['https://app.same.producao.com'])
    const response = await app.handle(
      new Request('http://localhost/teste', {
        headers: { origin: 'https://outro.com' },
      }),
    )

    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull()
    expect(response.headers.get('Vary')).toBe('Origin')
  })
})
