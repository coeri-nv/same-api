import { afterAll, afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

import { silenciarConsole } from '@/test-utils/silence-console'

// ---------------------------------------------------------------------------
// env.ts é um singleton com efeitos no import (parse do process.env + exit em
// caso de erro). Cada cenário reimporta o módulo com uma query string única
// (instâncias separadas no Bun) e mocka process.exit para não derrubar o
// processo de teste. Como o exit é mockado (não mata o processo), em cenários
// inválidos o módulo acaba relançando o ZodError original na importação.
// ---------------------------------------------------------------------------

silenciarConsole()

type EnvShape = {
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_TRUSTED_ORIGINS: string[]
  BETTER_AUTH_URL: string
  DATABASE_URL: string
  DISABLE_AUTH: boolean
  EXPOSE_NETWORK: boolean
  MAX_FILE_SIZE_MB: number
  NODE_ENV: 'development' | 'production' | 'test'
  PORT: number
}

// Seguro sob a validação atual: comprimento ≥ 32, nada repetido até o fim
// e diferente do placeholder do .env.example.
const SECRET_VALIDO = 'aB3dEf6hIj9kLm2nOp5qRs8tUv1wXy4zC7bD0gHqS5j'

const envOriginal = { ...process.env }
const exitOriginal = process.exit

let exitCodes: number[] = []

function aplicarEnv(vars: Record<string, string>, remover: string[] = []): void {
  for (const key of remover) delete process.env[key]
  Object.assign(process.env, vars)
}

async function capturarErro(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('Esperava que a promise rejeitasse')
}

async function importarEnv(caseName: string): Promise<EnvShape | undefined> {
  const modulo = (await import(`../env.ts?case=${caseName}`)) as { env: EnvShape | undefined }
  return modulo.env
}

function restaurarProcessEnv(): void {
  for (const key of Object.keys(process.env)) {
    if (!(key in envOriginal)) delete process.env[key]
  }
  Object.assign(process.env, envOriginal)
}

beforeEach(() => {
  restaurarProcessEnv()

  // O Bun carrega o .env do projeto: sem limpar EXPOSE_NETWORK, o valor local
  // do desenvolvedor vazaria como padrão dos cenários e mascararia os testes.
  delete process.env.EXPOSE_NETWORK

  exitCodes = []
  process.exit = ((code?: number) => {
    exitCodes.push(code ?? 0)
    return undefined as never
  }) as typeof process.exit
})

afterEach(() => {
  restaurarProcessEnv()
})

afterAll(() => {
  process.exit = exitOriginal
  restaurarProcessEnv()
})

describe('env - configuração válida', () => {
  it('deve aplicar os valores padrão de PORT e MAX_FILE_SIZE_MB', async () => {
    aplicarEnv(
      {
        BETTER_AUTH_SECRET: SECRET_VALIDO,
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
        NODE_ENV: 'test',
      },
      ['MAX_FILE_SIZE_MB', 'PORT'],
    )

    const env = await importarEnv('padrao')

    expect(env).toMatchObject({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      MAX_FILE_SIZE_MB: 50,
      NODE_ENV: 'test',
      PORT: 3001,
    })
  })

  it('deve usar os valores explícitos do ambiente', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: SECRET_VALIDO,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      // produção exige autenticação habilitada (ver trava em env.ts)
      DISABLE_AUTH: 'false',
      MAX_FILE_SIZE_MB: '10',
      NODE_ENV: 'production',
      PORT: '8080',
    })

    const env = await importarEnv('explicito')

    expect(env).toMatchObject({
      MAX_FILE_SIZE_MB: 10,
      NODE_ENV: 'production',
      PORT: 8080,
    })
  })

  it('deve desabilitar a autenticação apenas com DISABLE_AUTH=true', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: SECRET_VALIDO,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      DISABLE_AUTH: 'true',
      NODE_ENV: 'test',
    })

    const env = await importarEnv('disable-auth-true')

    expect(env).toMatchObject({ DISABLE_AUTH: true })
  })

  it('deve manter a autenticação habilitada por padrão (DISABLE_AUTH ausente)', async () => {
    aplicarEnv(
      {
        BETTER_AUTH_SECRET: SECRET_VALIDO,
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
        NODE_ENV: 'test',
      },
      ['DISABLE_AUTH'],
    )

    const env = await importarEnv('disable-auth-padrao')

    expect(env).toMatchObject({ DISABLE_AUTH: false })
  })

  it.each([
    ['true', true],
    ['false', false],
  ] as const)('deve converter EXPOSE_NETWORK=%s em booleano', async (valor, esperado) => {
    aplicarEnv({
      BETTER_AUTH_SECRET: SECRET_VALIDO,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      EXPOSE_NETWORK: valor,
      NODE_ENV: 'test',
    })

    const env = await importarEnv(`expose-network-${valor}`)

    expect(env).toMatchObject({ EXPOSE_NETWORK: esperado })
    expect(exitCodes).toEqual([])
  })

  it('deve manter a escuta apenas local por padrão (EXPOSE_NETWORK ausente)', async () => {
    aplicarEnv(
      {
        BETTER_AUTH_SECRET: SECRET_VALIDO,
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
        NODE_ENV: 'test',
      },
      ['EXPOSE_NETWORK'],
    )

    const env = await importarEnv('expose-network-padrao')

    expect(env).toMatchObject({ EXPOSE_NETWORK: false })
  })

  it('deve aceitar decimal em MAX_FILE_SIZE_MB', async () => {
    aplicarEnv(
      {
        BETTER_AUTH_SECRET: SECRET_VALIDO,
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
        MAX_FILE_SIZE_MB: '10.5',
        NODE_ENV: 'test',
      },
      ['PORT'],
    )

    const env = await importarEnv('decimal')

    expect(env).toMatchObject({ MAX_FILE_SIZE_MB: 10.5 })
  })
})

describe('env - configuração inválida', () => {
  it('deve encerrar o processo quando DATABASE_URL está ausente', async () => {
    aplicarEnv({ NODE_ENV: 'test' }, ['DATABASE_URL'])

    const error = await capturarErro(importarEnv('sem-db'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.path.join('.'))).toContain(
      'DATABASE_URL',
    )
    expect(exitCodes).toEqual([1])
  })

  it('deve encerrar o processo quando DATABASE_URL não é uma URL válida', async () => {
    aplicarEnv({ DATABASE_URL: 'não é uma url', NODE_ENV: 'test' })

    const error = await capturarErro(importarEnv('db-invalida'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.code)).toContain('invalid_format')
    expect(exitCodes).toEqual([1])
  })

  it('deve encerrar o processo quando NODE_ENV é inválido', async () => {
    aplicarEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      NODE_ENV: 'staging',
    })

    const error = await capturarErro(importarEnv('node-env-invalido'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.path.join('.'))).toContain('NODE_ENV')
    expect(exitCodes).toEqual([1])
  })

  it('deve encerrar o processo quando BETTER_AUTH_SECRET tem menos de 32 caracteres', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: 'curto-demais',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      NODE_ENV: 'test',
    })

    const error = await capturarErro(importarEnv('secret-curto'))

    expect(error).toBeInstanceOf(z.ZodError)
    const issues = (error as z.ZodError).issues
    expect(issues.map((issue) => issue.path.join('.'))).toContain('BETTER_AUTH_SECRET')
    expect(issues.map((issue) => issue.code)).toContain('too_small')
    expect(exitCodes).toEqual([1])
  })

  it('deve recusar o placeholder do .env.example como BETTER_AUTH_SECRET', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: 'coloque_um_segredo_aleatorio_com_pelo_menos_32_caracteres',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      NODE_ENV: 'test',
    })

    const error = await capturarErro(importarEnv('secret-placeholder'))

    expect(error).toBeInstanceOf(z.ZodError)
    const issues = (error as z.ZodError).issues
    expect(issues.map((issue) => issue.code)).toContain('custom')
    expect(issues.map((issue) => issue.message).join(' ')).toContain('segredo aleatório')
    expect(issues.map((issue) => issue.message).join(' ')).toContain('gerar:secret')
    expect(exitCodes).toEqual([1])
  })

  it('deve recusar BETTER_AUTH_SECRET com um único caractere repetido', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: 'x'.repeat(64),
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      NODE_ENV: 'test',
    })

    const error = await capturarErro(importarEnv('secret-repetido'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.code)).toContain('custom')
    expect(exitCodes).toEqual([1])
  })

  it('deve encerrar o processo quando DISABLE_AUTH tem valor inválido', async () => {
    aplicarEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      DISABLE_AUTH: 'sim',
      NODE_ENV: 'test',
    })

    const error = await capturarErro(importarEnv('disable-auth-invalido'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.path.join('.'))).toContain(
      'DISABLE_AUTH',
    )
    expect(exitCodes).toEqual([1])
  })

  it.each(['0.0.0.0', '127.0.0.1', 'localhost', 'sim', ''])(
    'deve encerrar o processo quando EXPOSE_NETWORK não é true/false (%s)',
    async (valor) => {
      aplicarEnv({
        BETTER_AUTH_SECRET: SECRET_VALIDO,
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
        EXPOSE_NETWORK: valor,
        NODE_ENV: 'test',
      })

      const error = await capturarErro(importarEnv(`expose-network-invalido-${valor || 'vazio'}`))

      expect(error).toBeInstanceOf(z.ZodError)
      expect((error as z.ZodError).issues.map((issue) => issue.path.join('.'))).toContain(
        'EXPOSE_NETWORK',
      )
      expect(exitCodes).toEqual([1])
    },
  )

  it('deve encerrar o processo quando MAX_FILE_SIZE_MB excede o máximo', async () => {
    aplicarEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      MAX_FILE_SIZE_MB: '300',
      NODE_ENV: 'test',
    })

    const error = await capturarErro(importarEnv('tamanho-max'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.code)).toContain('too_big')
    expect(exitCodes).toEqual([1])
  })

  it('deve encerrar o processo quando MAX_FILE_SIZE_MB não é numérico', async () => {
    aplicarEnv({
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      MAX_FILE_SIZE_MB: 'abc',
      NODE_ENV: 'test',
    })

    const error = await capturarErro(importarEnv('tamanho-invalido'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.code)).toContain('invalid_type')
    expect(exitCodes).toEqual([1])
  })
})

describe('env - DISABLE_AUTH em produção', () => {
  it('deve encerrar o processo quando DISABLE_AUTH=true em produção', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: SECRET_VALIDO,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      DISABLE_AUTH: 'true',
      NODE_ENV: 'production',
    })

    const error = await capturarErro(importarEnv('prod-disable-auth-true'))

    expect(error).toBeInstanceOf(z.ZodError)
    expect((error as z.ZodError).issues.map((issue) => issue.path.join('.'))).toContain(
      'DISABLE_AUTH',
    )
    expect((error as z.ZodError).issues.map((issue) => issue.message).join(' ')).toContain(
      'NODE_ENV=production',
    )
    expect(exitCodes).toEqual([1])
  })

  it('deve aceitar DISABLE_AUTH=false em produção', async () => {
    aplicarEnv({
      BETTER_AUTH_SECRET: SECRET_VALIDO,
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
      DISABLE_AUTH: 'false',
      NODE_ENV: 'production',
    })

    const env = await importarEnv('prod-disable-auth-false')

    expect(env).toMatchObject({ DISABLE_AUTH: false, NODE_ENV: 'production' })
    expect(exitCodes).toEqual([])
  })

  // Cobre o start de verdade: o processo real (bun src/index.ts) precisa
  // encerrar antes de abrir a porta, sem log de "Servidor iniciado".
  it('não deve iniciar o servidor com DISABLE_AUTH=true em produção', async () => {
    // de src/__tests__/ para a raiz do projeto
    const projectRoot = fileURLToPath(new URL('../../', import.meta.url))

    const processo = Bun.spawn([process.execPath, 'src/index.ts'], {
      cwd: projectRoot,
      env: {
        ...process.env,
        BETTER_AUTH_SECRET: SECRET_VALIDO,
        BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
        BETTER_AUTH_URL: 'http://localhost:3001',
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
        DISABLE_AUTH: 'true',
        NODE_ENV: 'production',
        PORT: '3999',
      },
      stderr: 'pipe',
      stdout: 'pipe',
    })

    // Se a trava faltar, o servidor sobe e ficaria escutando para sempre.
    const timeout = setTimeout(() => processo.kill(), 15_000)
    const exitCode = await processo.exited
    clearTimeout(timeout)

    const [stdout, stderr] = await Promise.all([
      new Response(processo.stdout).text(),
      new Response(processo.stderr).text(),
    ])

    expect(exitCode).toBe(1)
    expect(stderr).toContain('DISABLE_AUTH')
    expect(stderr).toContain('NODE_ENV=production')
    expect(stdout).not.toContain('Servidor iniciado')
    // Boot frio do src/index.ts real (Elysia + Better Auth + Drizzle) pode
    // passar do padrão de 5s do Bun; o kill acima é de 15s.
  }, 20_000)
})
