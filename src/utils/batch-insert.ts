import { db } from '@/database/client'

/**
 * Tamanho padrão dos lotes para inserção.
 * Cada INSERT terá no máximo esse número de registros,
 * evitando o erro PostgreSQL "bind message has N parameter formats but 0 parameters (08P01)"
 * que ocorre com batch INSERT muito grandes no Drizzle ORM.
 */
export const BATCH_SIZE = 50

/**
 * Insere registros em lotes (sem `.returning()`).
 * Útil para operações que não precisam dos IDs gerados.
 *
 * @example
 * ```ts
 * await batchInsert(importReportErrorTable, errors)
 * ```
 */
export async function batchInsert(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[],
): Promise<void> {
  if (data.length === 0) return

  for (let i = 0; i < data.length; i += BATCH_SIZE) {
    const chunk = data.slice(i, i + BATCH_SIZE)
    await db.insert(table).values(chunk)
  }
}

/**
 * Insere registros em lotes com `.returning()` e progresso opcional no terminal.
 * Retorna todos os registros inseridos (com os IDs gerados).
 *
 * @example
 * ```ts
 * const inserted = await batchInsertWithReturning(estudante, estudantes, { showProgress: true })
 * ```
 */
export async function batchInsertWithReturning(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  table: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[],
  options: { showProgress?: boolean } = {},
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any[]> {
  if (data.length === 0) return []

  const { showProgress = false } = options
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allResults: any[] = []

  for (let i = 0; i < data.length; i += BATCH_SIZE) {
    const chunk = data.slice(i, i + BATCH_SIZE)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const results = (await db.insert(table).values(chunk).returning()) as any[]
    allResults.push(...results)

    if (showProgress) {
      const progress = Math.min(i + BATCH_SIZE, data.length)
      process.stdout.write(`\r   🔄 ${progress}/${data.length}`)
    }
  }

  if (showProgress) {
    process.stdout.write('\n')
  }

  return allResults
}
