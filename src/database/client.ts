import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

import { env } from '@/env'

import { describeDatabaseError } from './errors'
import { table } from './schema'

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  idleTimeoutMillis: 30_000,
  max: 20,
})

// Erros em clientes OCIOSOS do pool não são fatais: o `pg` descarta o cliente
// quebrado e abre uma conexão nova na próxima query. O caso mais comum é o
// Postgres sendo parado/reiniciado (ex.: Laragon), quando o servidor fecha as
// conexões com FATAL 57P01 "terminating connection due to administrator
// command" — um evento por cliente ocioso. Aqui só registramos o fato em uma
// linha; `console.error(error)` despejava o objeto `Client` inteiro
// (centenas de linhas) por causa de `error.client`.
pool.on('error', (error) => {
  console.error(`[pool] conexão ociosa encerrada: ${describeDatabaseError(error)}`)
})

export const db = drizzle(pool, {
  schema: table,
})

export const closePool = async () => {
  await pool.end()
}
