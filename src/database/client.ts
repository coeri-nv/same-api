import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

import { env } from '@/env'

import { table } from './schema'

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  idleTimeoutMillis: 30_000,
  max: 20,
})

pool.on('error', (error) => {
  console.error('Pool error:', error)
})

export const db = drizzle(pool, {
  schema: table,
})

export const closePool = async () => {
  await pool.end()
}
