import { beforeEach, describe, expect, it, mock } from 'bun:test'

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const insertChunks: unknown[][] = []
const returningResults: unknown[][] = []

mock.module('@/database/client', () => ({
  db: {
    insert: (_table: unknown) => ({
      values: (data: unknown) => {
        insertChunks.push(data as unknown[])

        return {
          returning: () => Promise.resolve(returningResults.shift() ?? []),
          // Torna o builder "awaitable" (sem .returning()), como o batchInsert faz
          then: (resolve: (value: undefined) => void) => {
            resolve(undefined)
          },
        }
      },
    }),
  },
}))

const { BATCH_SIZE, batchInsert, batchInsertWithReturning } = await import('../batch-insert')

beforeEach(() => {
  insertChunks.length = 0
  returningResults.length = 0
})

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TABLE = Symbol('tabela')

function gerarRegistros(quantidade: number): { id: number }[] {
  return Array.from({ length: quantidade }, (_, i) => ({ id: i }))
}

function gerarResultados(quantidade: number): { id: number }[] {
  return Array.from({ length: quantidade }, (_, i) => ({ id: i, inserted: true }))
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('batchInsert', () => {
  it('deve expor BATCH_SIZE = 50', () => {
    expect(BATCH_SIZE).toBe(50)
  })

  it('deve retornar imediatamente sem inserir quando os dados estão vazios', async () => {
    await batchInsert(TABLE, [])

    expect(insertChunks).toHaveLength(0)
  })

  it('deve inserir todos os registros em um único lote quando ≤ BATCH_SIZE', async () => {
    const registros = gerarRegistros(3)

    await batchInsert(TABLE, registros)

    expect(insertChunks).toHaveLength(1)
    expect(insertChunks[0]).toEqual(registros)
  })

  it('deve dividir os registros em lotes de no máximo BATCH_SIZE', async () => {
    const registros = gerarRegistros(120)

    await batchInsert(TABLE, registros)

    expect(insertChunks).toHaveLength(3)
    expect(insertChunks[0]).toHaveLength(50)
    expect(insertChunks[1]).toHaveLength(50)
    expect(insertChunks[2]).toHaveLength(20)

    // Dados preservados na ordem original
    expect(insertChunks[0][0]).toEqual(registros[0])
    expect(insertChunks[2][19]).toEqual(registros[119])
  })
})

describe('batchInsertWithReturning', () => {
  it('deve retornar [] sem inserir quando os dados estão vazios', async () => {
    const resultado = await batchInsertWithReturning(TABLE, [])

    expect(resultado).toEqual([])
    expect(insertChunks).toHaveLength(0)
  })

  it('deve retornar todos os registros inseridos concatenados', async () => {
    const registros = gerarRegistros(120)
    const resultados = [gerarResultados(50), gerarResultados(50), gerarResultados(20)]
    returningResults.push(...resultados)

    const resultado = await batchInsertWithReturning(TABLE, registros)

    expect(resultado).toHaveLength(120)
    expect(resultado[0]).toEqual(resultados[0][0])
    expect(resultado[50]).toEqual(resultados[1][0])
    expect(resultado[119]).toEqual(resultados[2][19])
  })

  it('deve exibir progresso no terminal quando showProgress é true', async () => {
    const registros = gerarRegistros(120)
    returningResults.push(gerarResultados(50), gerarResultados(50), gerarResultados(20))

    const originalWrite = process.stdout.write
    const writes: string[] = []
    process.stdout.write = ((chunk: string | Uint8Array) => {
      writes.push(String(chunk))
      return true
    }) as typeof process.stdout.write

    let resultado: { id: number }[]
    try {
      resultado = await batchInsertWithReturning(TABLE, registros, { showProgress: true })
    } finally {
      process.stdout.write = originalWrite
    }

    expect(resultado).toHaveLength(120)

    const output = writes.join('')
    expect(output).toContain('50/120')
    expect(output).toContain('100/120')
    expect(output).toContain('120/120')
    expect(output.endsWith('\n')).toBe(true)
  })
})
