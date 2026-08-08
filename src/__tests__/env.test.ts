import { afterAll, afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { z } from 'zod'

// ---------------------------------------------------------------------------
// env.ts é um singleton com efeitos no import (parse do process.env + exit em
// caso de erro). Cada cenário reimporta o módulo com uma query string única
// (instâncias separadas no Bun) e mocka process.exit para não derrubar o
// processo de teste. Como o exit é mockado (não mata o processo), em cenários
// inválidos o módulo acaba relançando o ZodError original na importação.
// ---------------------------------------------------------------------------

type EnvShape = {
  DATABASE_URL: string
  MAX_FILE_SIZE_MB: number
  NODE_ENV: 'development' | 'production' | 'test'
  PORT: number
}

const envOriginal = { ...process.env }
const exitOriginal = process.exit
const consoleErrorOriginal = console.error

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

  exitCodes = []
  process.exit = ((code?: number) => {
    exitCodes.push(code ?? 0)
    return undefined as never
  }) as typeof process.exit
  console.error = () => {}
})

afterEach(() => {
  console.error = consoleErrorOriginal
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
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/same',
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

  it('deve aceitar decimal em MAX_FILE_SIZE_MB', async () => {
    aplicarEnv(
      {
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
