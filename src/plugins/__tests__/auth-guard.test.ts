import { afterEach, describe, expect, it, mock } from 'bun:test'
import { Elysia } from 'elysia'

type SessaoMock = null | {
  session: { token: string }
  user: { id: string; role: string }
}

const mockGetSession = mock<(args: { headers: Headers }) => Promise<SessaoMock> | SessaoMock>()

mock.module('@/auth', () => ({
  auth: {
    api: {
      getSession: mockGetSession,
    },
  },
}))

import { silenciarConsole } from '@/test-utils/silence-console'

import { authContext, exigirUsuario } from '../auth-context'
import { createAuthGuard } from '../auth-guard'
import { setupErrorHandler } from '../error-handler'

// não poluir a saída dos testes.
silenciarConsole()

function createApp(rolesPermitidas?: readonly string[], options?: { disableAuth?: boolean }) {
  return new Elysia()
    .use(setupErrorHandler)
    .use(createAuthGuard(rolesPermitidas, options))
    .get('/health', () => ({ status: 'healthy' }))
    .get('/health/live', () => ({ live: true }))
    .get('/health-admin', () => ({ admin: true }))
    .get('/docs', () => ({ docs: true }))
    .get('/docs/json', () => ({ openapi: true }))
    .get('/docs-interno', () => ({ interno: true }))
    .get('/api/auth/get-session', () => ({ session: null }))
    .get('/api/authz', () => ({ authz: true }))
    .get('/convites/aceitar', () => ({ aceito: true }))
    .get('/convites/aceitar-admin', () => ({ admin: true }))
    .get('/cursos', () => ({ data: [] }))
    .get('/me', ({ user }) => ({ user }))
    .get('/perfil', ({ user }) => ({ id: exigirUsuario(user).id }))
}

async function handle(
  app: ReturnType<typeof createApp>,
  path: string,
  role?: string,
): Promise<{ body: Record<string, unknown>; status: number }> {
  const headers: Record<string, string> = {}
  if (role !== undefined) {
    headers['x-test-role'] = role
  }

  const response = await app.handle(new Request(`http://localhost${path}`, { headers }))
  const body = await response.json()
  return { body, status: response.status }
}

afterEach(() => {
  mockGetSession.mockReset()
})

describe('createAuthGuard - rotas públicas bypassam a verificação', () => {
  it.each([
    '/health',
    '/health/live',
    '/docs',
    '/docs/json',
    '/convites/aceitar',
    '/api/auth/get-session',
  ])('deve permitir %s sem sessão e sem consultar a sessão', async (path) => {
    const app = createApp(undefined, { disableAuth: false })
    const { status } = await handle(app, path)

    expect(status).toBe(200)
    expect(mockGetSession).not.toHaveBeenCalled()
  })
})

describe('createAuthGuard - matching de rota pública por segmento', () => {
  it.each(['/health-admin', '/docs-interno', '/api/authz', '/convites/aceitar-admin'])(
    'não deve tratar %s como pública',
    async (path) => {
      mockGetSession.mockImplementation(() => null)

      const app = createApp(undefined, { disableAuth: false })
      const { body, status } = await handle(app, path)

      expect(status).toBe(401)
      expect(body).toMatchObject({ error: { code: 'UNAUTHORIZED' }, success: false })
      expect(mockGetSession).toHaveBeenCalledTimes(1)
    },
  )
})

describe('createAuthGuard - banco indisponível ao resolver a sessão', () => {
  it('deve traduzir a falha do driver em 503 DATABASE_UNAVAILABLE', async () => {
    // Formato real: Drizzle embrulha o erro do pg (code ECONNREFUSED) em
    // DrizzleQueryError; o Better Auth repassa esse erro para o getSession.
    const erroDoDriver = Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:5432'), {
      code: 'ECONNREFUSED',
    })
    mockGetSession.mockImplementation(() => {
      throw new Error('Failed query: select "session".* from "session"', { cause: erroDoDriver })
    })

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/cursos')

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

  it('deve manter o erro original quando a falha não é de conexão', async () => {
    mockGetSession.mockImplementation(() => {
      throw Object.assign(new Error('duplicate key value violates unique constraint'), {
        code: '23505',
      })
    })

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/cursos')

    expect(status).toBe(500)
    expect(body).toMatchObject({ error: { code: 'INTERNAL_ERROR' }, success: false })
  })
})

describe('createAuthGuard - sem sessão', () => {
  it('deve retornar 401 UNAUTHORIZED com a estrutura de erro padrão', async () => {
    mockGetSession.mockImplementation(() => null)

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/cursos')

    expect(status).toBe(401)
    expect(body).toEqual({
      error: {
        code: 'UNAUTHORIZED',
        details: null,
        message: 'Autenticação necessária. Faça login para continuar.',
        statusCode: 401,
      },
      success: false,
    })
  })
})

describe('createAuthGuard - sessão válida', () => {
  it('deve permitir a rota quando o role está entre os permitidos', async () => {
    mockGetSession.mockImplementation(({ headers }) => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: headers.get('x-test-role') ?? 'admin' },
    }))

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/cursos', 'admin')

    expect(status).toBe(200)
    expect(body).toEqual({ data: [] })
  })

  it('deve retornar 403 FORBIDDEN para role não permitida', async () => {
    mockGetSession.mockImplementation(({ headers }) => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: headers.get('x-test-role') ?? 'admin' },
    }))

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/cursos', 'coordenador')

    expect(status).toBe(403)
    expect(body).toEqual({
      error: {
        code: 'FORBIDDEN',
        details: null,
        message: 'Acesso negado. Você não tem permissão para acessar este recurso.',
        statusCode: 403,
      },
      success: false,
    })
  })

  it('deve retornar 403 quando o usuário não tem role definida', async () => {
    mockGetSession.mockImplementation(() => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: '' },
    }))

    const app = createApp(undefined, { disableAuth: false })
    const { status } = await handle(app, '/cursos')

    expect(status).toBe(403)
  })
})

describe('createAuthGuard - lista de roles customizada', () => {
  it('deve aceitar role adicionada à lista ao criar o guard', async () => {
    mockGetSession.mockImplementation(({ headers }) => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: headers.get('x-test-role') ?? 'admin' },
    }))

    const app = createApp(['admin', 'coordenador'], { disableAuth: false })
    const { status } = await handle(app, '/cursos', 'coordenador')

    expect(status).toBe(200)
  })
})

describe('createAuthGuard - padrão sem opções', () => {
  it('deve exigir sessão quando disableAuth é omitido (não depende do ambiente)', async () => {
    mockGetSession.mockImplementation(() => null)

    const app = new Elysia()
      .use(setupErrorHandler)
      .use(createAuthGuard())
      .get('/cursos', () => ({ data: [] }))

    const response = await app.handle(new Request('http://localhost/cursos'))

    expect(response.status).toBe(401)
    expect(mockGetSession).toHaveBeenCalledTimes(1)
  })
})

describe('createAuthGuard - resolução única da sessão no contexto', () => {
  it('deve consultar a sessão uma vez e injetar user/session no handler', async () => {
    mockGetSession.mockImplementation(() => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: 'admin' },
    }))

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/me')

    expect(status).toBe(200)
    expect(body).toEqual({ user: { id: 'u-1', role: 'admin' } })
    expect(mockGetSession).toHaveBeenCalledTimes(1)
  })

  it('deve permitir que o handler obtenha o id do usuário logado', async () => {
    mockGetSession.mockImplementation(() => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: 'admin' },
    }))

    const app = createApp(undefined, { disableAuth: false })
    const { body, status } = await handle(app, '/perfil')

    expect(status).toBe(200)
    expect(body).toEqual({ id: 'u-1' })
  })

  it('deve injetar o usuário em um módulo que também usa authContext, sem duplicar a consulta', async () => {
    mockGetSession.mockImplementation(() => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: 'admin' },
    }))

    // Mesmo arranjo dos módulos reais: o plugin do módulo também usa
    // authContext. O plugin nomeado é deduplicado pelo Elysia — a sessão é
    // consultada uma única vez por requisição.
    const modulo = new Elysia({ prefix: '/perfil' })
      .use(authContext)
      .get('', ({ user }) => ({ id: exigirUsuario(user).id }))

    const app = new Elysia()
      .use(setupErrorHandler)
      .use(createAuthGuard(undefined, { disableAuth: false }))
      .use(modulo)

    const response = await app.handle(new Request('http://localhost/perfil'))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ id: 'u-1' })
    expect(mockGetSession).toHaveBeenCalledTimes(1)
  })
})

describe('createAuthGuard - autenticação desabilitada (disableAuth)', () => {
  it('deve permitir rota protegida sem sessão', async () => {
    mockGetSession.mockImplementation(() => null)

    const app = createApp(['admin'], { disableAuth: true })
    const { body, status } = await handle(app, '/cursos')

    expect(status).toBe(200)
    expect(body).toEqual({ data: [] })
  })

  it('deve permitir rota de negócio sem role definida', async () => {
    const app = createApp(undefined, { disableAuth: true })
    const { status } = await handle(app, '/cursos')

    expect(status).toBe(200)
  })

  it('deve resolver a sessão quando existir e injetar o usuário no contexto', async () => {
    mockGetSession.mockImplementation(() => ({
      session: { token: 'tok' },
      user: { id: 'u-1', role: 'admin' },
    }))

    const app = createApp(undefined, { disableAuth: true })
    const { body, status } = await handle(app, '/me')

    expect(status).toBe(200)
    expect(body).toEqual({ user: { id: 'u-1', role: 'admin' } })
    expect(mockGetSession).toHaveBeenCalledTimes(1)
  })

  it('deve retornar 401 em rota que exige identidade (perfil) sem sessão', async () => {
    mockGetSession.mockImplementation(() => null)

    const app = createApp(undefined, { disableAuth: true })
    const { body, status } = await handle(app, '/perfil')

    expect(status).toBe(401)
    expect(body).toMatchObject({ error: { code: 'UNAUTHORIZED' }, success: false })
  })

  it('não deve consultar a sessão em /api/auth/* mesmo com disableAuth', async () => {
    // /api/auth/* é público também no contexto: o guard não interfere nele —
    // o bloqueio de endpoints nativos é responsabilidade do authPlugin
    // (ver auth.test.ts).
    const app = createApp(undefined, { disableAuth: true })
    const { status } = await handle(app, '/api/auth/get-session')

    expect(status).toBe(200)
    expect(mockGetSession).not.toHaveBeenCalled()
  })
})
