import { z } from 'zod'

const schemaDescriptions: Record<string, string> = {
  DATABASE_URL: 'Connection string do PostgreSQL',
  MAX_FILE_SIZE_MB: 'Tamanho máximo do arquivo de importação em megabytes',
  NODE_ENV: 'Ambiente de execução - development, production ou test',
  PORT: 'Porta da aplicação',
}

const envSchema = z.object({
  DATABASE_URL: z.url().describe(schemaDescriptions.DATABASE_URL),
  MAX_FILE_SIZE_MB: z.coerce
    .number()
    .positive()
    .max(200)
    .default(50)
    .describe(schemaDescriptions.MAX_FILE_SIZE_MB),
  NODE_ENV: z.enum(['development', 'production', 'test']).describe(schemaDescriptions.NODE_ENV),
  PORT: z.coerce.number().default(3001).describe(schemaDescriptions.PORT),
})

type Env = z.infer<typeof envSchema>

let env: Env

try {
  env = envSchema.parse(process.env)
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error(`
\x1b[31m\x1b[1m\n❌ Erro de Configuração\n\x1b[0m
`)

    console.error(`\x1b[90mAs seguintes variáveis de ambiente são obrigatórias:\n\x1b[0m`)

    for (const issue of error.issues) {
      const fieldName = issue.path.join('.')
      const description = schemaDescriptions[fieldName] || 'Campo obrigatório'

      console.error(`\x1b[31m  • ${fieldName}\x1b[0m`)
      console.error(`\x1b[90m    └─ ${description}\x1b[0m`)

      if (issue.code === 'invalid_type') {
        console.error(`\x1b[33m    ⚠️  Tipo esperado: ${issue.expected}\x1b[0m`)
      }
    }

    console.error(`\n\x1b[90m📝 Copie o arquivo .env.example:\n\x1b[0m`)
    console.error(`\x1b[36m   cp .env.example .env\n\x1b[0m`)
    console.error(`\x1b[90m   Depois edite o arquivo com os valores corretos.\n\x1b[0m`)

    process.exit(1)
  }

  throw error
}

export { env }
