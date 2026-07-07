/// <reference types="node" />

import { defineConfig } from 'drizzle-kit'

const url = process.env.DATABASE_URL

if (!url) {
  throw new Error('DATABASE_URL não definida')
}

export default defineConfig({
  dbCredentials: {
    url,
  },
  dialect: 'postgresql',
  out: './drizzle',
  schema: './src/database/schema.ts',
})
